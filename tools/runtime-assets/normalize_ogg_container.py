from __future__ import annotations

import argparse
from pathlib import Path


OGG_CAPTURE = b"OggS"
CRC_POLYNOMIAL = 0x04C11DB7


def ogg_crc(page: bytes) -> int:
    crc = 0
    for byte in page:
        crc ^= byte << 24
        for _ in range(8):
            crc = ((crc << 1) ^ CRC_POLYNOMIAL) & 0xFFFFFFFF if crc & 0x80000000 else (crc << 1) & 0xFFFFFFFF
    return crc


def normalize(path: Path, serial: int) -> None:
    data = bytearray(path.read_bytes())
    offset = 0
    page_count = 0
    while offset < len(data):
        if data[offset : offset + 4] != OGG_CAPTURE or offset + 27 > len(data):
            raise ValueError(f"Invalid Ogg page at byte {offset} in {path}")
        segment_count = data[offset + 26]
        table_end = offset + 27 + segment_count
        if table_end > len(data):
            raise ValueError(f"Truncated Ogg lacing table at byte {offset} in {path}")
        body_size = sum(data[offset + 27 : table_end])
        page_end = table_end + body_size
        if page_end > len(data):
            raise ValueError(f"Truncated Ogg page at byte {offset} in {path}")
        data[offset + 14 : offset + 18] = serial.to_bytes(4, "little")
        data[offset + 22 : offset + 26] = b"\0\0\0\0"
        checksum = ogg_crc(bytes(data[offset:page_end]))
        data[offset + 22 : offset + 26] = checksum.to_bytes(4, "little")
        offset = page_end
        page_count += 1
    if page_count == 0:
        raise ValueError(f"No Ogg pages found in {path}")
    path.write_bytes(data)


def main() -> None:
    parser = argparse.ArgumentParser(description="Normalize Ogg stream serials and page CRCs deterministically.")
    parser.add_argument("path", type=Path)
    parser.add_argument("--serial", type=lambda value: int(value, 0), default=0x4C4C4D02)
    args = parser.parse_args()
    normalize(args.path, args.serial)


if __name__ == "__main__":
    main()
