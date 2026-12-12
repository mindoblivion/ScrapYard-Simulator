#!/usr/bin/env python3
"""16 KB page-size check for an AAB/APK (Play requirement, targetSdk 35+).

Passes trivially when the bundle ships no native .so (this app: WebView +
Play Billing are Java). If .so files appear later, every PT_LOAD segment
must declare p_align >= 16384, and any stored (uncompressed) .so in an APK must sit at a 16 KB-aligned
ZIP offset. For AABs, this script checks ELF segment alignment; APK ZIP
alignment is verified on the generated APK. Exit 1 on failure.
"""
import struct, sys, zipfile

PAGE = 16384

def elf_load_aligns(data):
    if data[:4] != b"\x7fELF":
        return None
    is64 = data[4] == 2
    endian = "<" if data[5] == 1 else ">"
    if is64:
        phoff = struct.unpack_from(endian + "Q", data, 32)[0]
        phentsize, phnum = struct.unpack_from(endian + "HH", data, 54)
        align_off, align_fmt = 48, "Q"
    else:
        phoff = struct.unpack_from(endian + "I", data, 28)[0]
        phentsize, phnum = struct.unpack_from(endian + "HH", data, 42)
        align_off, align_fmt = 28, "I"
    aligns = []
    for i in range(phnum):
        off = phoff + i * phentsize
        p_type = struct.unpack_from(endian + "I", data, off)[0]
        if p_type == 1:  # PT_LOAD
            aligns.append(struct.unpack_from(endian + align_fmt, data, off + align_off)[0])
    return aligns

def local_data_offset(archive_path, info):
    # ZIP alignment padding is stored in the *local* file header extra field.
    # zipfile.ZipInfo.extra is the central-directory extra field and may not
    # include that padding, so using it here falsely reports aligned .so files.
    with open(archive_path, "rb") as raw:
        raw.seek(info.header_offset)
        header = raw.read(30)
    if len(header) != 30:
        raise ValueError(f"{info.filename}: truncated local ZIP header")
    fields = struct.unpack("<IHHHHHIIIHH", header)
    signature, name_len, extra_len = fields[0], fields[-2], fields[-1]
    if signature != 0x04034B50:
        raise ValueError(f"{info.filename}: invalid local ZIP header signature")
    return info.header_offset + 30 + name_len + extra_len

def main(path):
    fails = []
    is_apk = path.lower().endswith('.apk')
    with zipfile.ZipFile(path) as z:
        sos = [i for i in z.infolist() if i.filename.endswith(".so")]
        if not sos:
            print(f"{path}: no native .so shipped - 16 KB requirement N/A, OK")
            return 0
        for info in sos:
            aligns = elf_load_aligns(z.read(info.filename))
            if aligns is None:
                fails.append(f"{info.filename}: not an ELF file")
                continue
            bad = [a for a in aligns if a < PAGE]
            if bad:
                fails.append(f"{info.filename}: PT_LOAD p_align {bad} < {PAGE}")
            if is_apk and info.compress_type == zipfile.ZIP_STORED:
                # Use the actual local-header name/extra lengths; zipfile's
                # info.extra describes the central directory, not local padding.
                data_off = local_data_offset(path, info)
                if data_off % PAGE:
                    fails.append(f"{info.filename}: stored at unaligned zip offset {data_off}")
            print(f"{info.filename}: PT_LOAD aligns={aligns}")
    if fails:
        print("FAIL:", *fails, sep="\n")
        return 1
    print("OK: all .so 16 KB aligned")
    return 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
