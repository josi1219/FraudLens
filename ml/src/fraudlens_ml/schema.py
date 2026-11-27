PCA_COLUMNS: list[str] = [f"V{i}" for i in range(1, 29)]
INPUT_COLUMNS: list[str] = ["Time", *PCA_COLUMNS, "Amount"]
LABEL_COLUMN = "Class"
MODEL_FEATURES: list[str] = [*PCA_COLUMNS, "Amount", "hour_of_day"]
SECONDS_PER_DAY = 86_400
DEFAULT_REVIEW_COST = 5.0
