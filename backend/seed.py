"""
Seed the database with fictional demo workers so Explore looks populated.
Run with: python seed.py
"""
from app.database import SessionLocal, Base, engine
from app.models.user import User
from app.models.profile import Profile
from app.models.skill import Skill
from app.models.experience import WorkExperience
from app.models.story import Story
from app.services.security import hash_password

Base.metadata.create_all(bind=engine)

DEMO_USERS = [
    {
        "full_name": "Ramesh Kumar",
        "email": "ramesh.mason@demo.astitva",
        "occupation": "Mason",
        "years": 14,
        "city": "Pune, Maharashtra",
        "native": "Gaya, Bihar",
        "languages": "Hindi, English",
        "skills": ["Brickwork", "Plastering", "Tile Fitting"],
        "intro": "I have spent over a decade building homes for families across Pune, one wall at a time.",
        "experiences": [
            {"job_title": "Site Mason", "organization": "Shivam Constructions", "duration": "2016 - Present", "description": "Lead mason for residential building projects."},
        ],
    },
    {
        "full_name": "Suresh Yadav",
        "email": "suresh.electrician@demo.astitva",
        "occupation": "Electrician",
        "years": 9,
        "city": "Bengaluru, Karnataka",
        "native": "Lucknow, Uttar Pradesh",
        "languages": "Hindi, Kannada",
        "skills": ["Wiring", "Panel Installation", "Solar Setup"],
        "intro": "I wire homes and offices safely, and I'm now learning solar installation for a greener future.",
        "experiences": [
            {"job_title": "Electrician", "organization": "BrightVolt Services", "duration": "2018 - Present", "description": "Residential and commercial electrical installation and repair."},
        ],
    },
    {
        "full_name": "Manoj Prajapati",
        "email": "manoj.carpenter@demo.astitva",
        "occupation": "Carpenter",
        "years": 20,
        "city": "Ahmedabad, Gujarat",
        "native": "Jaipur, Rajasthan",
        "languages": "Hindi, Gujarati",
        "skills": ["Furniture Making", "Modular Kitchens", "Wood Finishing"],
        "intro": "Wood has been my craft for twenty years - from simple chairs to full modular kitchens.",
        "experiences": [
            {"job_title": "Master Carpenter", "organization": "Self-employed", "duration": "2010 - Present", "description": "Custom furniture and interior woodwork for homes and offices."},
        ],
    },
    {
        "full_name": "Iqbal Sheikh",
        "email": "iqbal.welder@demo.astitva",
        "occupation": "Welder",
        "years": 11,
        "city": "Surat, Gujarat",
        "native": "Bhagalpur, Bihar",
        "languages": "Hindi, Urdu",
        "skills": ["Arc Welding", "Structural Fabrication", "Pipe Welding"],
        "intro": "I fabricate the steel frames that hold up factories and warehouses across Gujarat.",
        "experiences": [
            {"job_title": "Welder", "organization": "SteelCraft Fabricators", "duration": "2014 - Present", "description": "Structural steel welding for industrial projects."},
        ],
    },
    {
        "full_name": "Lakshmi Devi",
        "email": "lakshmi.tailor@demo.astitva",
        "occupation": "Tailor",
        "years": 16,
        "city": "Chennai, Tamil Nadu",
        "native": "Madurai, Tamil Nadu",
        "languages": "Tamil, English",
        "skills": ["Garment Stitching", "Alterations", "Embroidery"],
        "intro": "I have stitched everything from school uniforms to wedding outfits for my community.",
        "experiences": [
            {"job_title": "Tailor & Boutique Owner", "organization": "Lakshmi Boutique", "duration": "2009 - Present", "description": "Custom stitching, alterations, and embroidery services."},
        ],
    },
]


def run():
    db = SessionLocal()
    try:
        for u in DEMO_USERS:
            existing = db.query(User).filter(User.email == u["email"]).first()
            if existing:
                continue

            user = User(
                full_name=u["full_name"],
                email=u["email"],
                password_hash=hash_password("Demo@1234"),
                preferred_language="en",
            )
            db.add(user)
            db.flush()

            profile = Profile(
                user_id=user.id,
                primary_occupation=u["occupation"],
                years_experience=u["years"],
                current_city=u["city"],
                native_place=u["native"],
                languages=u["languages"],
            )
            db.add(profile)

            story = Story(
                user_id=user.id,
                introduction_original=u["intro"],
                introduction_language="en",
                is_public=True,
            )
            db.add(story)

            for skill_name in u["skills"]:
                db.add(Skill(user_id=user.id, name=skill_name, is_public=True))

            for exp in u["experiences"]:
                db.add(WorkExperience(user_id=user.id, is_public=True, **exp))

            db.commit()
            print(f"Seeded: {u['full_name']} ({u['email']})")

        print("\nSeeding complete. Demo password for all seeded accounts: Demo@1234")
    finally:
        db.close()


if __name__ == "__main__":
    run()
