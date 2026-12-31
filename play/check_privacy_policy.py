#!/usr/bin/env python3
"""Guard privacy disclosures against Android backup and both store billing integrations."""
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
EN = ROOT / "play" / "PRIVACY_POLICY.md"
ES = ROOT / "play" / "PRIVACY_POLICY_ES.md"
PLAY_BILLING = ROOT / "app" / "src" / "play" / "java" / "com" / "mindoblivion" / "scrapyard" / "BillingManager.kt"
AMAZON_BILLING = ROOT / "app" / "src" / "amazon" / "java" / "com" / "mindoblivion" / "scrapyard" / "StoreBilling.kt"
AMAZON_MANIFEST = ROOT / "app" / "src" / "amazon" / "AndroidManifest.xml"
AMAZON_RVS_WORKER = ROOT / "amazon-rvs-worker" / "src" / "index.mjs"
MANIFEST = ROOT / "app" / "src" / "main" / "AndroidManifest.xml"
MODERN_RULES = ROOT / "app" / "src" / "main" / "res" / "xml" / "data_extraction_rules.xml"
LEGACY_RULES = ROOT / "app" / "src" / "main" / "res" / "xml" / "backup_rules.xml"
ANDROID_NS = "{http://schemas.android.com/apk/res/android}"

checks = []
failures = []


def require(label: str, text: str, phrases: tuple[str, ...]) -> None:
    # Normalize whitespace so a required disclosure still matches when the
    # policy prose wraps it across lines (same treatment forbid() already had).
    normalized = " ".join(text.casefold().split())
    missing = [
        phrase
        for phrase in phrases
        if " ".join(phrase.casefold().split()) not in normalized
    ]
    if missing:
        failures.append(f"{label}: missing required disclosure(s): {', '.join(missing)}")
    else:
        checks.append(f"{label}: required disclosures present")


def forbid(label: str, text: str, phrases: tuple[str, ...]) -> None:
    normalized = " ".join(text.casefold().split())
    found = [phrase for phrase in phrases if " ".join(phrase.casefold().split()) in normalized]
    if found:
        failures.append(f"{label}: outdated or misleading absolute claim(s): {', '.join(found)}")
    else:
        checks.append(f"{label}: outdated absolute claims absent")


def require_root_exclusion(label: str, section: ET.Element) -> None:
    excluded = any(
        child.tag == "exclude"
        and child.get("domain") == "root"
        and child.get("path") == "."
        for child in section
    )
    if excluded:
        checks.append(f"{label}: all app-private data explicitly excluded")
    else:
        failures.append(f"{label}: missing <exclude domain=\"root\" path=\".\" />")


for path in (EN, ES, PLAY_BILLING, AMAZON_BILLING, AMAZON_MANIFEST, AMAZON_RVS_WORKER, MANIFEST, MODERN_RULES, LEGACY_RULES):
    if not path.is_file():
        failures.append(f"missing required file: {path.relative_to(ROOT)}")

if not failures:
    en = EN.read_text(encoding="utf-8")
    es = ES.read_text(encoding="utf-8")
    billing = PLAY_BILLING.read_text(encoding="utf-8")
    amazon_billing = AMAZON_BILLING.read_text(encoding="utf-8")
    amazon_manifest = AMAZON_MANIFEST.read_text(encoding="utf-8")
    amazon_rvs_worker = AMAZON_RVS_WORKER.read_text(encoding="utf-8")

    require("English privacy policy", en, (
        "Google Play Billing Library",
        "Amazon Appstore SDK",
        "app-specific Amazon user ID",
        "receipt IDs are processed in memory",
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
        "Amazon Appstore",
        "ID de usuario de Amazon específico para la aplicación",
        "ID de recibo se procesan en memoria",
        "ID del producto",
        "estado de compra",
        "token",
        "servidor del desarrollador",
        "https://mindoblivion.github.io/scrapyard-privacy/es/",
        "desactiva la copia de seguridad en la nube de Android",
        "transferencia de datos privados entre dispositivos",
    ))
    require("Billing implementation evidence", billing, (
        "queryPurchasesAsync",
        "purchaseToken",
        "acknowledgePurchase",
        "PASS_PRODUCT_ID",
    ))
    require("Amazon IAP implementation evidence", amazon_billing, (
        "PurchasingService.registerListener",
        "PurchasingService.getPurchaseUpdates(purchaseUpdatesReset)",
        "PurchasingService.getPurchaseUpdates(false)",
        "verifyReceipts",
        "AMAZON_RVS_URL",
        "FulfillmentResult.FULFILLED",
        "getProductData",
        "notifyFulfillment",
        "PASS_PRODUCT_ID",
        'put("store", "amazon")',
    ))
    require("Amazon RVS server verification", amazon_rvs_worker, (
        "AMAZON_RVS_SHARED_SECRET",
        "/version/1.0/verifyReceiptId/developer/",
        "productType === \"ENTITLED\"",
        "cancelDate === null",
        "verification_unavailable",
        "const ready = Boolean(env.AMAZON_RVS_SHARED_SECRET)",
        "environment: mode",
    ))
    forbid("Amazon Android billing source", amazon_billing, (
        "AMAZON_RVS_SHARED_SECRET",
        "developerSecret",
    ))
    require("Amazon IAP manifest", amazon_manifest, (
        "com.amazon.sdktestclient",
        "com.amazon.venezia",
        "com.amazon.device.iap.ResponseReceiver",
        "com.amazon.inapp.purchasing.NOTIFY",
    ))
    forbid("English privacy policy", en, (
        "We do not collect any personal data.",
        "The game itself does not connect to the internet",
        "Android's own device backup may include the app's data",
    ))
    forbid("Spanish privacy policy", es, (
        "No recopilamos ningún dato personal.",
        "El juego en sí no se conecta a internet",
        "La copia de seguridad de Android puede incluir los datos de la aplicación",
    ))

    try:
        manifest = ET.parse(MANIFEST).getroot()
        application = manifest.find("application")
        if application is None:
            failures.append("Android manifest: missing application element")
        else:
            if application.get(ANDROID_NS + "allowBackup") == "false":
                checks.append("Android manifest: allowBackup is false")
            else:
                failures.append("Android manifest: allowBackup must remain false")
            if application.get(ANDROID_NS + "dataExtractionRules") == "@xml/data_extraction_rules":
                checks.append("Android manifest: modern data extraction rules are attached")
            else:
                failures.append("Android manifest: dataExtractionRules must reference @xml/data_extraction_rules")
            if application.get(ANDROID_NS + "fullBackupContent") == "@xml/backup_rules":
                checks.append("Android manifest: legacy backup rules are attached")
            else:
                failures.append("Android manifest: fullBackupContent must reference @xml/backup_rules")

        modern = ET.parse(MODERN_RULES).getroot()
        if modern.tag != "data-extraction-rules":
            failures.append("Modern backup rules: root must be data-extraction-rules")
        else:
            cloud = modern.find("cloud-backup")
            transfer = modern.find("device-transfer")
            if cloud is None:
                failures.append("Modern backup rules: missing cloud-backup section")
            else:
                require_root_exclusion("Modern cloud backup rules", cloud)
            if transfer is None:
                failures.append("Modern backup rules: missing device-transfer section")
            else:
                require_root_exclusion("Modern device-transfer rules", transfer)

        legacy = ET.parse(LEGACY_RULES).getroot()
        if legacy.tag != "full-backup-content":
            failures.append("Legacy backup rules: root must be full-backup-content")
        else:
            require_root_exclusion("Legacy backup rules", legacy)
    except (ET.ParseError, OSError) as error:
        failures.append(f"Android backup configuration could not be parsed: {error}")

for line in checks:
    print(f"OK: {line}")
for failure in failures:
    print(f"FAIL: {failure}")
print(f"Privacy policy audit: {len(checks)} checks, {len(failures)} failures")
sys.exit(1 if failures else 0)
