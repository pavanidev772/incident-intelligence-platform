
from sqlalchemy import inspect, text

from database import Base, engine
import models


# Create any new tables, including the users table.
Base.metadata.create_all(bind=engine)

# Check whether the incidents table already has user_id.
inspector = inspect(engine)
columns = [column["name"] for column in inspector.get_columns("incidents")]

if "user_id" not in columns:
    with engine.begin() as connection:
        connection.execute(
            text(
                "ALTER TABLE incidents "
                "ADD COLUMN user_id INTEGER REFERENCES users(id)"
            )
        )
    print("Added user_id column successfully.")
else:
    print("user_id column already exists.")

print("Authentication database migration completed.")
