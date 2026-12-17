#!/usr/bin/env python3
"""Guard the bundled EN/ES privacy policies against known Billing disclosure drift."""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
EN = ROOT / "play" / "PRIVACY_POLICY.md"
ES = ROOT / "play" / "PRIVACY_POLICY_ES.md"
BILLING = ROOT / "app" / "src" / "main" / "java" / "com" / "mindoblivion" / "scrapyard" / "BillingManager.kt"

checks = []
failures = []

def require(label: str, text: str, phrases: tuple[str, ...]) -> None:
    missing = [phrase for phrase in phrases if phrase.casefold() not in text.casefold()]
    if missing:
        failures.append(f"{label}: missing required disclosure(s): {', '.join(missing)}")
    else:
        checks.append(f"{label}: required disclosures present")

def forbid(label: str, text: str, phrases: tuple[str, ...]) -> None:
    found = [phrase for phrase in phrases if phrase.casefold() in text.casefold()]
    if found:
        failures.append(f"{label}: outdated or misleading absolute claim(s): {', '.join(found)}")
    else:
        checks.append(f"{label}: outdated absolute claims absent")

for path in (EN, ES, BILLING):
    if not path.is_file():
        failures.append(f"missing required file: {path.relative_to(ROOT)}")

if not failures:
    en = EN.read_text(encoding="utf-8")
    es = ES.read_text(encoding="utf-8")
    billing = BILLING.read_text(encoding="utf-8")

    require("English privacy policy", en, (
        "Google Play Billing Library",
        "product ID",
        "purchase state",
        "purchase token",
        "acknowledgement request",
        "developer-operated server",
        "https://mindoblivion.github.io/scrapyard-privacy/",
        "Android cloud backup and device-to-device transfer are disabled",
    ))
    require("Spanish privacy policy", es, (
        "Google Play Billing",
        "ID del producto",
        "estado de compra",
        "token",
        "servidor del desarrollador",
        "https://mindoblivion.github.io/scrapyard-privacy/es/",
        "desactiva la copia de seguridad en la nube de Android",
    ))
    require("Billing implementation evidence", billing, (
        "queryPurchasesAsync",
        "purchaseToken",
        "acknowledgePurchase",
        "PASS_PRODUCT_ID",
    ))
    forbid("English privacy policy", en, (
        "We do not collect any personal data.",
        "The game itself does not connect to the internet",
        "Android's own device backup\nmay include the app's data",
    ))
    forbid("Spanish privacy policy", es, (
        "No recopilamos ningún dato personal.",
        "El juego en sí no se conecta a internet",
        "La copia de seguridad de Android\npuede incluir los datos de la aplicación",
    ))

for line in checks:
    print(f"OK: {line}")
for failure in failures:
    print(f"FAIL: {failure}")
print(f"Privacy policy audit: {len(checks)} checks, {len(failures)} failures")
sys.exit(1 if failures else 0)
