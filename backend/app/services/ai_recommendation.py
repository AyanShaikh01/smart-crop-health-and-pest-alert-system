import os
import time

from dotenv import load_dotenv
from google import genai
from google.genai import types
from pydantic import BaseModel


load_dotenv()


GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")


# Primary and fallback models.
# All are currently listed as stable Gemini models.
PRIMARY_MODEL = "gemini-3.8-flash"
FALLBACK_MODEL = "gemini-3.7-flash"


class AIRecommendation(BaseModel):
    farmer_message: str
    explanation: str
    action_steps: list[str]
    caution: str


def _call_gemini(
    client,
    model_name: str,
    prompt: str
):
    """
    Call Gemini with structured JSON output.
    """

    return client.models.generate_content(
        model=model_name,
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=AIRecommendation
        )
    )


def enhance_recommendation(
    rule_recommendation: dict
) -> dict | None:

    """
    Enhance a trusted rule-based recommendation with Gemini.

    The AI does not replace the rule engine.
    If Gemini is unavailable, None is returned and the
    application continues using the rule-based recommendation.
    """

    if not GEMINI_API_KEY:

        print(
            "GEMINI_API_KEY is not configured."
        )

        return None

    client = genai.Client(
    api_key=GEMINI_API_KEY,
    http_options=types.HttpOptions(
        timeout=8000,
        retry_options=types.HttpRetryOptions(
            attempts=1
        ),
    ),
)

    condition = rule_recommendation.get(
        "condition",
        "Unknown"
    )

    confidence = rule_recommendation.get(
        "confidence",
        0
    )

    confidence_level = rule_recommendation.get(
        "confidence_level",
        "unknown"
    )

    severity = rule_recommendation.get(
        "severity",
        "Unknown"
    )

    title = rule_recommendation.get(
        "title",
        ""
    )

    actions = rule_recommendation.get(
        "actions",
        []
    )

    warning = rule_recommendation.get(
        "warning"
    )

    prompt = f"""
You are the AI explanation layer of SCHPAS
(Smart Crop Health and Pest Alert System).

Use ONLY the trusted rule-based recommendation supplied below.

MODEL RESULT
Condition: {condition}
Confidence: {confidence:.2%}
Confidence level: {confidence_level}
Severity: {severity}
Title: {title}

TRUSTED ACTIONS
{actions}

MODEL WARNING
{warning}

YOUR TASK

Rewrite the supplied recommendation so that it is easy for
a farmer to understand.

STRICT RULES:

1. Do not change the predicted condition.
2. Do not change the confidence level.
3. Do not change the severity.
4. Do not invent a diagnosis.
5. Do not invent pesticides or chemical names.
6. Do not invent dosages or application rates.
7. Do not invent treatment schedules.
8. Do not introduce new agricultural instructions.
9. Do not contradict the supplied actions.
10. Keep the explanation concise.
11. Preserve uncertainty when the model warning indicates uncertainty.

Return only structured JSON matching the required schema.
"""

    # --------------------------------------------------------
    # Attempt 1: primary model
    # --------------------------------------------------------

    for attempt in range(2):

        try:

            response = _call_gemini(
                client,
                PRIMARY_MODEL,
                prompt
            )

            if response.parsed:

                return response.parsed.model_dump()

            if response.text:

                return AIRecommendation.model_validate_json(
                    response.text
                ).model_dump()

            return None

        except Exception as error:

            error_text = str(error)

            print(
                f"Gemini primary attempt "
                f"{attempt + 1}/3 failed:",
                error_text
            )

            # Retry only temporary availability failures.
            if (
                "503" not in error_text
                and "UNAVAILABLE" not in error_text
            ):
                break

            # Exponential backoff.
            time.sleep(
                2 ** attempt
            )

    # --------------------------------------------------------
    # Attempt fallback model
    # --------------------------------------------------------

    print(
        f"Trying fallback Gemini model: "
        f"{FALLBACK_MODEL}"
    )

    try:

        response = _call_gemini(
            client,
            FALLBACK_MODEL,
            prompt
        )

        if response.parsed:

            return response.parsed.model_dump()

        if response.text:

            return AIRecommendation.model_validate_json(
                response.text
            ).model_dump()

    except Exception as error:

        print(
            "Gemini fallback failed:",
            repr(error)
        )

    # --------------------------------------------------------
    # AI enhancement unavailable
    # --------------------------------------------------------

    print(
        "AI enhancement unavailable. "
        "Using rule-based recommendation."
    )

    return None