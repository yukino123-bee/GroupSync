from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    ENVIRONMENT: str = "production"
    DOCS_ENABLED: bool = False
    DATABASE_URL: str = ""
    SECRET_KEY: str = "change-me"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    FRONTEND_URL: str = "https://gsync-silk.vercel.app"
    # On Render this should point at a persistent disk mount (e.g. /var/data/uploads).
    UPLOAD_DIR: str = "./uploads"
    MAX_UPLOAD_MB: int = 20
    # Comma-separated OAuth client IDs (web, Android, iOS) allowed to sign in with Google.
    GOOGLE_CLIENT_ID: str = "184477568578-b07lnta8g6j0mu45ts3trbpsg6hjdds6.apps.googleusercontent.com"
    RESEND_API_KEY: str = ""
    RESEND_FROM_EMAIL: str = "GroupSync <onboarding@resend.dev>"

    @model_validator(mode="after")
    def validate_production_settings(self) -> "Settings":
        if self.ENVIRONMENT.lower() == "production":
            if not self.DATABASE_URL:
                raise ValueError("DATABASE_URL must be set in production")
            if self.SECRET_KEY == "change-me" or len(self.SECRET_KEY) < 32:
                raise ValueError("SECRET_KEY must be a strong random string (at least 32 characters) in production")
        return self


settings = Settings()
