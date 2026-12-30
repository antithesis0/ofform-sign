// AGPL-3 section 13: everyone using this modified copy over a network must be offered its source.
const SOURCE_URL = "https://github.com/antithesis0/swurv-opensign/tree/swurv-theme";

const SourceLink = ({ className = "" }) => (
  <p className={`text-[11px] text-base-content/70 ${className}`}>
    ofform is Swurv&apos;s e-signature service, built on OpenSign.{" "}
    <a
      href={SOURCE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="underline text-blue-600"
    >
      Source code
    </a>
  </p>
);

export default SourceLink;
