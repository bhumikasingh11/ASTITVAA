"""
Hardcoded Saathi help directory.

This is intentionally kept simple for the MVP.
No database, GPS, Google Maps, or external location API is used.

IMPORTANT:
This directory is under development. Verify local resources before
using this data in production.
"""


CITY_OPTIONS = [
    "Indore",
    "Bhopal",
    "Mumbai",
    "Delhi",
    "Bengaluru",
    "Pune",
    "Ahmedabad",
    "Hyderabad",
    "Chennai",
    "Kolkata",
]


CATEGORY_OPTIONS = [
    "Wage / Payment",
    "Workplace Harassment",
    "Physical Assault / Violence",
    "Threats / Bullying",
    "Unsafe Workplace",
    "Employment / Termination",
    "Discrimination",
    "Other",
]


# General verified resources that can be used regardless of city.
GENERAL_RESOURCES = {
    "emergency": [
        {
            "name": "Emergency Response Support System",
            "type": "phone",
            "value": "112",
            "description": "For immediate danger or emergency assistance.",
        }
    ],
    "legal": [
        {
            "name": "National Legal Services Authority (NALSA)",
            "type": "website",
            "value": "https://nalsa.gov.in/",
            "description": "Official information about free legal services and legal aid.",
        },
        {
            "name": "NALSA Legal Services",
            "type": "website",
            "value": "https://nalsa.gov.in/legal-services/",
            "description": "Information about accessing legal services and legal aid.",
        },
    ],
}


# City-specific resources.
#
# Keep only resources that have been verified before presenting them
# as a production/official local contact.
CITY_RESOURCES = {
    "Indore": {
        "police": [
            {
                "name": "Emergency Police Assistance",
                "type": "phone",
                "value": "112",
                "description": "For immediate danger or police assistance.",
            }
        ],
        "legal": GENERAL_RESOURCES["legal"],
    },

    "Bhopal": {
        "police": [
            {
                "name": "Emergency Police Assistance",
                "type": "phone",
                "value": "112",
                "description": "For immediate danger or police assistance.",
            }
        ],
        "legal": GENERAL_RESOURCES["legal"],
    },

    "Mumbai": {
        "police": [
            {
                "name": "Emergency Police Assistance",
                "type": "phone",
                "value": "112",
                "description": "For immediate danger or police assistance.",
            }
        ],
        "legal": GENERAL_RESOURCES["legal"],
    },

    "Delhi": {
        "police": [
            {
                "name": "Emergency Police Assistance",
                "type": "phone",
                "value": "112",
                "description": "For immediate danger or police assistance.",
            }
        ],
        "legal": GENERAL_RESOURCES["legal"],
    },

    "Bengaluru": {
        "police": [
            {
                "name": "Emergency Police Assistance",
                "type": "phone",
                "value": "112",
                "description": "For immediate danger or police assistance.",
            }
        ],
        "legal": GENERAL_RESOURCES["legal"],
    },

    "Pune": {
        "police": [
            {
                "name": "Emergency Police Assistance",
                "type": "phone",
                "value": "112",
                "description": "For immediate danger or police assistance.",
            }
        ],
        "legal": GENERAL_RESOURCES["legal"],
    },

    "Ahmedabad": {
        "police": [
            {
                "name": "Emergency Police Assistance",
                "type": "phone",
                "value": "112",
                "description": "For immediate danger or police assistance.",
            }
        ],
        "legal": GENERAL_RESOURCES["legal"],
    },

    "Hyderabad": {
        "police": [
            {
                "name": "Emergency Police Assistance",
                "type": "phone",
                "value": "112",
                "description": "For immediate danger or police assistance.",
            }
        ],
        "legal": GENERAL_RESOURCES["legal"],
    },

    "Chennai": {
        "police": [
            {
                "name": "Emergency Police Assistance",
                "type": "phone",
                "value": "112",
                "description": "For immediate danger or police assistance.",
            }
        ],
        "legal": GENERAL_RESOURCES["legal"],
    },

    "Kolkata": {
        "police": [
            {
                "name": "Emergency Police Assistance",
                "type": "phone",
                "value": "112",
                "description": "For immediate danger or police assistance.",
            }
        ],
        "legal": GENERAL_RESOURCES["legal"],
    },
}


def get_saathi_help(city: str = "", category: str = ""):
    """
    Return hardcoded help resources for the selected city/category.

    This function is intentionally simple.
    It does not use AI, a database, GPS, or external APIs.
    """

    city = (city or "").strip()

    city_data = CITY_RESOURCES.get(city, {})

    # Always provide emergency + legal resources.
    resources = {
        "city": city,
        "category": category,
        "under_development": True,
        "emergency": city_data.get(
            "emergency",
            GENERAL_RESOURCES["emergency"],
        ),
        "police": city_data.get("police", []),
        "legal": city_data.get("legal", GENERAL_RESOURCES["legal"]),
        "labour": city_data.get("labour", []),
        "child": city_data.get("child", []),
        "other": city_data.get("other", []),
    }

    # Category-based ordering/additions.
    if category == "Physical Assault / Violence":
        resources["priority"] = ["emergency", "police", "legal"]

    elif category == "Threats / Bullying":
        resources["priority"] = ["police", "legal", "emergency"]

    elif category == "Wage / Payment":
        resources["priority"] = ["labour", "legal"]

    elif category == "Workplace Harassment":
        resources["priority"] = ["legal", "labour"]

    elif category == "Employment / Termination":
        resources["priority"] = ["labour", "legal"]

    elif category == "Unsafe Workplace":
        resources["priority"] = ["emergency", "labour", "legal"]

    elif category == "Discrimination":
        resources["priority"] = ["legal", "labour"]

    else:
        resources["priority"] = ["legal", "emergency"]

    return resources