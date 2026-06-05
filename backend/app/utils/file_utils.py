import re
from pathlib import Path
from uuid import uuid4


def safe_suffix(filename: str) -> str:
    suffix = Path(filename).suffix.lower()
    return suffix if re.fullmatch(r"\.[a-z0-9]{1,8}", suffix) else ".audio"


def unique_filename(original_name: str) -> str:
    return f"{uuid4()}{safe_suffix(original_name)}"
