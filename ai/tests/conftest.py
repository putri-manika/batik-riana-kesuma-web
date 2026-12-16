import dataclasses
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from app.config.settings import settings  # noqa: E402
from app.services.container import build  # noqa: E402
from app.services.llm_client import DisabledLLM  # noqa: E402


@pytest.fixture(scope="session")
def test_settings(tmp_path_factory):
    tmp = tmp_path_factory.mktemp("run")
    # Nilai default eksplisit agar tes tidak dipengaruhi .env lokal
    return dataclasses.replace(settings, log_dir=tmp / "logs", model_path=tmp / "no_model.joblib",
                               intent_threshold=0.5, faq_threshold=0.30, include_unconfirmed_faq=False,
                               ease_chest_cm=4.0, ease_hip_cm=4.0, admin_whatsapp="", llm_provider="none",
                               llm_api_key="")


@pytest.fixture(scope="session")
def container(test_settings):
    return build(test_settings, llm=DisabledLLM())


@pytest.fixture
def make_container(test_settings):
    def _make(llm=None, **overrides):
        return build(dataclasses.replace(test_settings, **overrides), llm=llm or DisabledLLM())
    return _make
