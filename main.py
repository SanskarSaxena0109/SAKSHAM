from fastapi import FastAPI
import logging

from app.api.routes import email_routes

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

app = FastAPI(
    title="Email Service API",
    description="Automated email system with support for alerts, payments, notices, and actions",
    version="1.0.0"
)

# Include routers
app.include_router(email_routes.router)


@app.get("/")
async def root():
    return {
        "message": "Email Service API",
        "version": "1.0.0",
        "endpoints": {
            "alert": "/email/send-alert",
            "payment": "/email/send-payment-link",
            "notice": "/email/send-notice",
            "action": "/email/send-action",
            "health": "/email/health"
        }
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
