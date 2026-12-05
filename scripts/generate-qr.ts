import fs from "fs";
import path from "path";
import QRCode from "qrcode";

function validateProductionUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(
      `Invalid URL "${rawUrl}". Provide a full production URL like https://events.example.com`
    );
  }

  if (parsed.protocol !== "https:") {
    throw new Error(
      `Refusing non-HTTPS URL "${rawUrl}". The final event QR code must point to an HTTPS production URL.`
    );
  }

  const host = parsed.hostname.toLowerCase();
  const forbiddenHosts = ["localhost", "127.0.0.1", "0.0.0.0", "::1"];
  if (
    forbiddenHosts.includes(host) ||
    host.endsWith(".local") ||
    host.endsWith(".localhost") ||
    /^192\.168\./.test(host) ||
    /^10\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  ) {
    throw new Error(
      `Refusing local/private hostname "${host}". Generate the final QR code only with the live public production URL.`
    );
  }

  return parsed;
}

async function main() {
  const inputUrl = process.argv[2]?.trim();
  if (!inputUrl) {
    console.error(
      "Usage: npm run generate-qr -- https://your-production-domain.com"
    );
    process.exit(1);
  }

  const targetUrl = validateProductionUrl(inputUrl).toString();
  const outputDir = path.resolve(process.cwd(), "qr-assets");
  fs.mkdirSync(outputDir, { recursive: true });

  const pngPath = path.join(outputDir, "event-registration-qr.png");
  const svgPath = path.join(outputDir, "event-registration-qr.svg");

  const qrColors = {
    dark: "#1F382C", // Deep Daraja Forest Green — high contrast on white for reliable mobile scanning
    light: "#FFFFFF",
  };

  await QRCode.toFile(pngPath, targetUrl, {
    type: "png",
    width: 2048,
    margin: 4,
    errorCorrectionLevel: "H",
    color: qrColors,
  });

  const svgContent = await QRCode.toString(targetUrl, {
    type: "svg",
    margin: 4,
    errorCorrectionLevel: "H",
    color: qrColors,
  });

  fs.writeFileSync(svgPath, svgContent, "utf8");

  const pngStats = fs.statSync(pngPath);
  const svgStats = fs.statSync(svgPath);

  console.log("Production Event QR Code generated successfully!");
  console.log(`  Target URL : ${targetUrl}`);
  console.log(`  PNG (2048px): ${pngPath} (${pngStats.size} bytes)`);
  console.log(`  SVG (vector): ${svgPath} (${svgStats.size} bytes)`);
  console.log(
    "\nNext step: Scan the QR code with a mobile phone camera to verify it opens the live registration page."
  );
}

main().catch((err) => {
  console.error("QR generation failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
