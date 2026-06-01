from fastapi import FastAPI

app = FastAPI(title="LinkVault API")


@app.get("/")
def health_check():
    return {"status": "ok"}
