from abc import ABC, abstractmethod
from urllib.parse import urljoin

from app.core.config import settings


class Translator(ABC):
    @abstractmethod
    def translate(self, text: str, source_lang: str, target_lang: str) -> str:
        raise NotImplementedError


class DummyTranslator(Translator):
    def translate(self, text: str, source_lang: str, target_lang: str) -> str:
        if not text.strip():
            return ""
        return f"[translation disabled] {text}"


class ArgosTranslator(Translator):
    def translate(self, text: str, source_lang: str, target_lang: str) -> str:
        try:
            import argostranslate.translate
        except ImportError:
            return f"[argos not installed] {text}"
        try:
            return argostranslate.translate.translate(text, source_lang, target_lang)
        except Exception as exc:
            return f"[argos translation failed: {exc}] {text}"


class GoogleTranslatorProvider(Translator):
    def translate(self, text: str, source_lang: str, target_lang: str) -> str:
        if not text.strip():
            return ""
        try:
            from deep_translator import GoogleTranslator
        except ImportError:
            return f"[deep-translator not installed] {text}"
        try:
            source = "auto" if source_lang in ("", "auto") else source_lang
            return GoogleTranslator(source=source, target=target_lang).translate(text)
        except Exception as exc:
            return f"[google translation failed: {exc}] {text}"


class OllamaTranslator(Translator):
    def translate(self, text: str, source_lang: str, target_lang: str) -> str:
        if not text.strip():
            return ""
        try:
            import requests
        except ImportError:
            return f"[requests not installed] {text}"

        headers = {"Content-Type": "application/json"}
        if settings.OLLAMA_API_KEY:
            auth_header = settings.OLLAMA_AUTH_HEADER.strip()
            if auth_header.lower() == "authorization":
                headers[auth_header] = f"Bearer {settings.OLLAMA_API_KEY}"
            else:
                headers[auth_header] = settings.OLLAMA_API_KEY

        prompt = self._build_prompt(text, source_lang, target_lang)
        chat_payload = {
            "model": settings.OLLAMA_MODEL,
            "stream": False,
            "messages": [
                {
                    "role": "system",
                    "content": (
                        "You are a translation engine. Return only the translated text. "
                        "Do not add explanations, notes, markdown, quotes, or alternatives."
                    ),
                },
                {"role": "user", "content": prompt},
            ],
        }

        try:
            response = requests.post(
                self._endpoint("api/chat"),
                json=chat_payload,
                headers=headers,
                timeout=settings.OLLAMA_TIMEOUT_SECONDS,
            )
            if response.status_code == 404:
                return self._translate_generate(prompt, headers)
            self._raise_for_status(response)
            data = response.json()
            translated = data.get("message", {}).get("content", "")
            return translated.strip() or f"[ollama empty response] {text}"
        except Exception as exc:
            return f"[ollama translation failed: {exc}] {text}"

    def _translate_generate(self, prompt: str, headers: dict[str, str]) -> str:
        import requests

        payload = {
            "model": settings.OLLAMA_MODEL,
            "stream": False,
            "prompt": (
                "You are a translation engine. Return only the translated text.\n\n"
                f"{prompt}"
            ),
        }
        response = requests.post(
            self._endpoint("api/generate"),
            json=payload,
            headers=headers,
            timeout=settings.OLLAMA_TIMEOUT_SECONDS,
        )
        self._raise_for_status(response)
        data = response.json()
        translated = data.get("response", "")
        return translated.strip()

    def _endpoint(self, path: str) -> str:
        return urljoin(settings.OLLAMA_URL.rstrip("/") + "/", path)

    def _raise_for_status(self, response) -> None:
        if response.ok:
            return
        detail = response.text.strip().replace("\n", " ")
        raise RuntimeError(f"{response.status_code} {response.reason}: {detail[:300]}")

    def _build_prompt(self, text: str, source_lang: str, target_lang: str) -> str:
        source = "auto-detected source language" if source_lang in ("", "auto") else source_lang
        return (
            f"Translate from {source} to {target_lang}.\n"
            "Keep names, numbers, punctuation, and paragraph breaks natural in the target language.\n"
            "Return only the translation.\n\n"
            f"Text:\n{text}"
        )


class OptionalExternalTranslator(Translator):
    def translate(self, text: str, source_lang: str, target_lang: str) -> str:
        if not settings.TRANSLATION_API_KEY:
            return f"[external translation not configured] {text}"
        return f"[external provider placeholder] {text}"


def get_translator() -> Translator:
    provider = settings.TRANSLATION_PROVIDER.lower()
    if provider == "argos":
        return ArgosTranslator()
    if provider in ("google", "deep-translator", "deep_translator"):
        return GoogleTranslatorProvider()
    if provider == "ollama":
        return OllamaTranslator()
    if provider == "external":
        return OptionalExternalTranslator()
    return DummyTranslator()
