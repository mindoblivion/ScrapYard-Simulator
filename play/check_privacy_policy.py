#!/usr/bin/env python3
"""Guard store privacy disclosures and verify the Amazon build has no billing integration."""
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
EN = ROOT / "play" / "PRIVACY_POLICY.md"
ES = ROOT / "play" / "PRIVACY_POLICY_ES.md"
PLAY_BILLING = ROOT / "app" / "src" / "play" / "java" / "com" / "mindoblivion" / "scrapyard" / "BillingManager.kt"
AMAZON_DISABLED_BILLING = ROOT / "app" / "src" / "amazon" / "java" / "com" / "mindoblivion" / "scrapyard" / "DisabledPassBilling.kt"
AMAZON_MANIFEST = ROOT / "app" / "src" / "amazon" / "AndroidManifest.xml"
GRADLE_BUILD = ROOT / "app" / "build.gradle.kts"
VERSION_CATALOG = ROOT / "gradle" / "libs.versions.toml"
PROGUARD = ROOT / "app" / "proguard-rules.pro"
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


for path in (EN, ES, PLAY_BILLING, AMAZON_DISABLED_BILLING, AMAZON_MANIFEST, GRADLE_BUILD, VERSION_CATALOG, PROGUARD, MANIFEST, MODERN_RULES, LEGACY_RULES):
    if not path.is_file():
        failures.append(f"missing required file: {path.relative_to(ROOT)}")

if not failures:
    en = EN.read_text(encoding="utf-8")
    es = ES.read_text(encoding="utf-8")
    billing = PLAY_BILLING.read_text(encoding="utf-8")
    amazon_billing = AMAZON_DISABLED_BILLING.read_text(encoding="utf-8")
    amazon_manifest = AMAZON_MANIFEST.read_text(encoding="utf-8")
    gradle_build = GRADLE_BUILD.read_text(encoding="utf-8")
    version_catalog = VERSION_CATALOG.read_text(encoding="utf-8")
    proguard = PROGUARD.read_text(encoding="utf-8")

    require("English privacy policy", en, (
        "Google Play Billing Library",
        "Amazon Fire edition has no in-app purchases",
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
        "La edición Amazon Fire no tiene compras integradas",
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
    require("Amazon disabled billing implementation", amazon_billing, (
        "PassState.json",
        "false, false, false, null",
    ))
    forbid("Amazon disabled billing implementation", amazon_billing, (
        "com.amazon.device.iap",
        "PurchasingService",
        "AMAZON_RVS_URL",
        "verifyReceipts",
    ))
    forbid("Amazon Android manifest", amazon_manifest, (
        "android.permission.INTERNET",
        "android.permission.ACCESS_NETWORK_STATE",
        "com.amazon.sdktestclient",
        "com.amazon.venezia",
        "com.amazon.device.iap.ResponseReceiver",
        "com.amazon.inapp.purchasing.NOTIFY",
    ))
    forbid("Amazon Gradle configuration", gradle_build + version_catalog, (
        "amazon-appstore-sdk",
        "amazonIap",
        "AMAZON_RVS_URL",
    ))
    forbid("Amazon ProGuard rules", proguard, (
        "com.amazon.device.iap",
        "Amazon Appstore IAP",
    ))
    forbid("English privacy policy", en, (
        "We do not collect any personal data.",
        "The game itself does not connect to the internet",
        "Android's own device backup may include the app's data",
        "Amazon Appstore SDK",
        "Amazon user ID",
        "receipt IDs",
        "Amazon Appstore handles purchases",
    ))
    forbid("Spanish privacy policy", es, (
        "No recopilamos ningún dato personal.",
        "El juego en sí no se conecta a internet",
        "La copia de seguridad de Android puede incluir los datos de la aplicación",
        "SDK de Amazon Appstore",
        "ID de usuario de Amazon",
        "ID de recibo",
        "Amazon Appstore gestiona las compras",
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

        amazon = ET.parse(AMAZON_MANIFEST).getroot()
        amazon_permissions = {
            node.get(ANDROID_NS + "name")
            for node in amazon.findall("uses-permission")
        }
        unexpected = amazon_permissions & {
            "android.permission.INTERNET",
            "android.permission.ACCESS_NETWORK_STATE",
        }
        if unexpected:
            failures.append(f"Amazon manifest: unexpected network permission(s): {', '.join(sorted(unexpected))}")
        else:
            checks.append("Amazon manifest: no billing network permissions")
        if amazon.find("application/receiver") is None and amazon.find("queries") is None:
            checks.append("Amazon manifest: no billing receiver or package visibility")
        else:
            failures.append("Amazon manifest: billing receiver or package visibility remains")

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
