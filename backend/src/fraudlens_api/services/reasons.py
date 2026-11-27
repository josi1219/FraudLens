from fraudlens_ml.inference import Reason as ModelReason

from fraudlens_api.schemas import Reason

REASON_DECIMALS = 6


def to_reason_schemas(reasons: list[ModelReason]) -> list[Reason]:
    return [
        Reason(
            feature=reason.feature,
            value=round(reason.value, REASON_DECIMALS),
            contribution=round(reason.contribution, REASON_DECIMALS),
        )
        for reason in reasons
    ]
