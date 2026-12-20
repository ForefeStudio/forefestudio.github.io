#!/usr/bin/env python3
"""
Google Play Console istatistiklerini panel için hazırlar.

Play Console, her uygulamanın günlük indirme / kaldırma / aktif cihaz
sayılarını aylık CSV dosyaları olarak bir Google Cloud Storage kovasına
(pubsite_prod_rev_...) yazar. Bu betik o dosyaları okur ve panelin
açabileceği tek bir dosya üretir: play-stats.js

İki kullanım şekli var:

  1) Doğrudan Play Console kovasından (servis hesabı ile):
       python play_stats.py --bucket pubsite_prod_rev_0123456789 --key servis-hesabi.json

  2) Play Console'dan elle indirdiğin CSV'lerden (hiç kurulum gerekmez):
       python play_stats.py --local indirilen_raporlar_klasoru

Seçenekler:
  --names oyunlar.json   {"com.firma.oyun": "Oyunun Adı", ...} paket adı -> görünen ad
  --months 4             kaç aylık veri okunacağı (varsayılan 4, 90 günü kapsar)
  --watch 60             her 60 dakikada bir tekrar çek (açık kalır)
  --out play-stats.js    çıktı dosyası (varsayılan: bu betiğin yanında)

ÖNEMLİ: play-stats.js gerçek verini içerir. Herkese açık bir depoya veya
web sitesine koyma. Servis hesabı anahtarını (.json) da kimseyle paylaşma.
"""

import argparse
import csv
import datetime as dt
import io
import json
import os
import re
import sys
import time

FILE_RE = re.compile(r"installs_(?P<pkg>[A-Za-z0-9_.]+)_(?P<ym>\d{6})_overview\.csv$")

# CSV başlığı (normalize edilmiş) -> çıktıdaki alan adı
COLUMNS = {
    "date": "date",
    "packagename": "package",
    "dailydeviceinstalls": "dailyDeviceInstalls",
    "dailydeviceuninstalls": "dailyDeviceUninstalls",
    "dailydeviceupgrades": "dailyDeviceUpgrades",
    "totaluserinstalls": "totalUserInstalls",
    "dailyuserinstalls": "dailyUserInstalls",
    "dailyuseruninstalls": "dailyUserUninstalls",
    "activedeviceinstalls": "activeDeviceInstalls",
    "installevents": "installEvents",
    "updateevents": "updateEvents",
    "uninstallevents": "uninstallEvents",
}


def norm(header):
    return re.sub(r"[^a-z]", "", header.lower())


def decode(raw):
    """Play Console CSV'leri genelde UTF-16 (BOM'lu) gelir; bazen UTF-8."""
    if raw.startswith((b"\xff\xfe", b"\xfe\xff")):
        return raw.decode("utf-16")
    try:
        return raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        return raw.decode("utf-16")


def parse_date(text):
    text = text.strip()
    for fmt in ("%Y-%m-%d", "%Y%m%d", "%b %d, %Y", "%d.%m.%Y", "%m/%d/%Y"):
        try:
            return dt.datetime.strptime(text, fmt).date().isoformat()
        except ValueError:
            pass
    return None


def parse_int(text):
    text = (text or "").strip().replace(",", "")
    if not text:
        return None
    try:
        return int(float(text))
    except ValueError:
        return None


def parse_csv(raw):
    rows = []
    reader = csv.reader(io.StringIO(decode(raw)))
    header = None
    for rec in reader:
        if not rec or not any(c.strip() for c in rec):
            continue
        if header is None:
            header = [COLUMNS.get(norm(h)) for h in rec]
            if "date" not in header:
                raise ValueError("Beklenen 'Date' sütunu bulunamadı: %s" % rec)
            continue
        row = {}
        for key, val in zip(header, rec):
            if key is None:
                continue
            if key == "date":
                row["date"] = parse_date(val)
            elif key == "package":
                row["package"] = val.strip()
            else:
                row[key] = parse_int(val)
        if row.get("date"):
            rows.append(row)
    return rows


def wanted_months(n):
    today = dt.date.today()
    y, m = today.year, today.month
    out = set()
    for _ in range(n):
        out.add("%04d%02d" % (y, m))
        m -= 1
        if m == 0:
            y, m = y - 1, 12
    return out


def files_from_local(folder, months):
    for root, _, names in os.walk(folder):
        for name in names:
            mt = FILE_RE.search(name)
            if mt and mt.group("ym") in months:
                with open(os.path.join(root, name), "rb") as fh:
                    yield mt.group("pkg"), fh.read()


def files_from_bucket(bucket, key, months):
    try:
        from google.cloud import storage
    except ImportError:
        sys.exit("google-cloud-storage kurulu değil. Kur:  pip install google-cloud-storage")
    client = storage.Client.from_service_account_json(key) if key else storage.Client()
    bucket = bucket.replace("gs://", "").strip("/")
    for blob in client.list_blobs(bucket, prefix="stats/installs/"):
        mt = FILE_RE.search(blob.name)
        if mt and mt.group("ym") in months:
            yield mt.group("pkg"), blob.download_as_bytes()


def build(files, names):
    apps = {}
    for pkg, raw in files:
        try:
            rows = parse_csv(raw)
        except Exception as exc:  # bozuk dosya tüm çalışmayı durdurmasın
            print("  ! %s okunamadı: %s" % (pkg, exc), file=sys.stderr)
            continue
        days = apps.setdefault(pkg, {})
        for r in rows:
            r.pop("package", None)
            days[r["date"]] = r
    out = []
    for pkg in sorted(apps):
        days = [apps[pkg][d] for d in sorted(apps[pkg])]
        out.append({"package": pkg, "name": names.get(pkg) or pkg, "days": days})
    return out


def write(apps, out_path, source):
    payload = {
        "source": source,
        "generatedAt": dt.datetime.now().astimezone().isoformat(timespec="seconds"),
        "apps": apps,
    }
    tmp = out_path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        fh.write("// Otomatik üretildi: play_stats.py. Gerçek veri içerir, paylaşma.\n")
        fh.write("window.PLAY_STATS = ")
        json.dump(payload, fh, ensure_ascii=False, separators=(",", ":"))
        fh.write(";\n")
    os.replace(tmp, out_path)


def run(args, names):
    months = wanted_months(args.months)
    if args.local:
        files = files_from_local(args.local, months)
        source = "Play Console (elle indirilen CSV)"
    else:
        files = files_from_bucket(args.bucket, args.key, months)
        source = "Play Console (Cloud Storage raporları)"
    apps = build(files, names)
    if not apps:
        print("Uyarı: hiç 'installs_..._overview.csv' dosyası bulunamadı (son %d ay)." % args.months, file=sys.stderr)
        return False
    write(apps, args.out, source)
    last = max(d["date"] for a in apps for d in a["days"])
    print("%d oyun yazıldı -> %s (son veri günü: %s)" % (len(apps), args.out, last))
    return True


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    p = argparse.ArgumentParser(description="Play Console istatistiklerini panel için hazırlar.")
    src = p.add_mutually_exclusive_group(required=True)
    src.add_argument("--bucket", help="Play Console kovası, ör. pubsite_prod_rev_0123456789")
    src.add_argument("--local", help="Elle indirilen CSV dosyalarının klasörü")
    p.add_argument("--key", help="Servis hesabı anahtar dosyası (.json)")
    p.add_argument("--names", help="Paket adı -> oyun adı eşlemesi (.json)")
    p.add_argument("--months", type=int, default=4)
    p.add_argument("--watch", type=int, default=0, help="Dakika cinsinden tekrar aralığı")
    p.add_argument("--out", default=os.path.join(here, "play-stats.js"))
    args = p.parse_args()

    names = {}
    if args.names:
        with open(args.names, encoding="utf-8") as fh:
            names = json.load(fh)

    ok = run(args, names)
    while args.watch > 0:
        time.sleep(args.watch * 60)
        try:
            run(args, names)
        except Exception as exc:  # ağ hatasında bir sonraki turu bekle
            print("  ! Çekme başarısız: %s" % exc, file=sys.stderr)
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
