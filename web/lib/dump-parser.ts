/**
 * Client-side Windows minidump (.dmp / MDMP / PAGEDU64) header parser.
 * Zero bytes are uploaded — runs strictly in the browser on an ArrayBuffer.
 */

export interface ParsedDumpResult {
  supported: boolean;
  format: "MDMP" | "PAGEDU64" | "UNKNOWN";
  fileSizeBytes: number;
  bugcheckCode: string | null;
  modules: string[];
  error?: string;
}

const MODULE_REGEX = /[A-Za-z0-9_.-]{2,48}\.(?:sys|dll|exe)/gi;

export function parseDumpBuffer(buffer: ArrayBuffer): ParsedDumpResult {
  const bytes = new Uint8Array(buffer);
  const fileSizeBytes = bytes.length;
  if (fileSizeBytes < 64) {
    return {
      supported: false,
      format: "UNKNOWN",
      fileSizeBytes,
      bugcheckCode: null,
      modules: [],
      error: "File is too small to be a valid Windows minidump header (minimum 64 bytes).",
    };
  }

  const asciiHeader = new TextDecoder("ascii", { fatal: false }).decode(bytes.subarray(0, 8));
  const isMdmp = asciiHeader.startsWith("MDMP");
  const isPagedu = asciiHeader.startsWith("PAGEDU64");

  if (!isMdmp && !isPagedu) {
    return {
      supported: false,
      format: "UNKNOWN",
      fileSizeBytes,
      bugcheckCode: null,
      modules: [],
      error: `Unsupported file signature "${asciiHeader.slice(0, 4).replace(/[^\x20-\x7e]/g, ".")}". Expected MDMP or PAGEDU64 Windows crash dump.`,
    };
  }

  // Bugcheck code sits at offset 0x38 (little-endian uint32) for PAGEDU64 headers
  let bugcheckCode: string | null = null;
  if (isPagedu && fileSizeBytes >= 0x3c) {
    const view = new DataView(buffer);
    const code = view.getUint32(0x38, true);
    bugcheckCode = `0x${code.toString(16).toUpperCase().padStart(8, "0")}`;
  }

  // Extract printable module names (.sys / .dll / .exe) from first 4 MB
  const scanSlice = bytes.subarray(0, Math.min(fileSizeBytes, 4 * 1024 * 1024));
  const text = new TextDecoder("latin1").decode(scanSlice);
  const found = new Set<string>();
  let match: RegExpExecArray | null;
  while ((match = MODULE_REGEX.exec(text)) !== null) {
    found.add(match[0].toLowerCase());
    if (found.size >= 40) break;
  }

  return {
    supported: true,
    format: isMdmp ? "MDMP" : "PAGEDU64",
    fileSizeBytes,
    bugcheckCode,
    modules: Array.from(found).sort(),
  };
}
