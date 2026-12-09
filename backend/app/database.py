import os
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

MONGODB_URI = os.getenv("MONGODB_URI")
DATABASE_NAME = os.getenv("DATABASE_NAME")

if not MONGODB_URI:
    raise ValueError("MONGODB_URI is not defined in .env")

if not DATABASE_NAME:
    raise ValueError("DATABASE_NAME is not defined in .env")

client = MongoClient(MONGODB_URI)
database = client[DATABASE_NAME]

def connect_to_mongodb():
    try:
        client.admin.command("ping")

        database["users"].create_index(
    "email",
    unique=True 
)
        print("MongoDB connected successfully")
    except Exception as error:
        print("MongoDB connection failed:", error)
        raise


def get_database():
    return database

def close_mongodb_connection():
    client.close()
    print("MongoDB connection closed")

