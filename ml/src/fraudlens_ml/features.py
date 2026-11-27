import pandas as pd

from fraudlens_ml.schema import INPUT_COLUMNS, MODEL_FEATURES, PCA_COLUMNS, SECONDS_PER_DAY


def build_features(transactions: pd.DataFrame) -> pd.DataFrame:
    missing = [column for column in INPUT_COLUMNS if column not in transactions.columns]
    if missing:
        raise ValueError(f"Missing required columns: {', '.join(missing)}")
    features = transactions[[*PCA_COLUMNS, "Amount"]].astype("float64")
    seconds_into_day = transactions["Time"].astype("float64") % SECONDS_PER_DAY
    features["hour_of_day"] = seconds_into_day // 3600
    return features[MODEL_FEATURES]
