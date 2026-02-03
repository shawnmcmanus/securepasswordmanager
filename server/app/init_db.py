from app.core.database import engine, Base

# IMPORTANT: import ALL models here
from app.models.user import User

print("Creating tables...")
Base.metadata.create_all(bind=engine)
print("Done.")
