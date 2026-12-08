import { notFound } from "next/navigation";

import cal from "@/dc/preview/type-calibration.json";

/**
 * Dev-only: Figma's sample strings in every text style, one per row, for the
 * text-width calibration (QUALITY_BAR_PIXEL §6). e2e/tools/type_calibrate.mjs
 * shoots each row and compares its ink width with Figma's. Never built into
 * production.
 */
export default function DcCalibrationPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div className="dc min-h-dvh bg-dc-bg py-6 pr-6 pl-40">
      {Object.entries(cal.styles).map(([style, s]) =>
        s.samples.map(([text], i) => (
          <div key={`${style}-${i}`} className="py-1">
            <span data-cal={`${style}:${i}`} className={`dc-${style} inline-block px-3 py-1 text-dc-ink`} style={{ whiteSpace: "pre" }}>
              {text}
            </span>
          </div>
        )),
      )}
    </div>
  );
}
