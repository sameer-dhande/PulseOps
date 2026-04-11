
import sys
sys.path.insert(0, '/media/sameer/New Volume/amzn-resume-projects/PulseOps/ml-service')

try:
    from fastapi import FastAPI
    from uvicorn import run
    
    app = FastAPI(title="PulseOps ML Service")
    
    @app.get("/health")
    def health():
        return {"status": "healthy", "service": "ml-anomaly-detection"}
    
    @app.get("/")
    def root():
        return {"service": "PulseOps ML", "phase": 4, "status": "ready"}
    
    @app.post("/predict")
    def predict(logs: list = None):
        return {"predictions": [], "anomalies": 0}
    
    if __name__ == "__main__":
        run(app, host="0.0.0.0", port=5000)
except Exception as e:
    print(f"ERROR: {e}")
    import traceback
    traceback.print_exc()
