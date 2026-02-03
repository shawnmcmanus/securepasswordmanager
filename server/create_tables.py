from app.core.database import engine, Base

# IMPORTANT: import ALL models so SQLAlchemy knows about them
from app.models.user import User

print("Creating tables...")
Base.metadata.create_all(bind=engine)
print("Done.")