import { describe, expect, it } from "vitest";
import { htmlToText, isPrivateAddress } from "./html";

describe("htmlToText", () => {
  it("removes scripts, styles and tags", () => {
    const html =
      "<head><title>x</title></head><style>a{}</style><script>alert(1)</script><h1>Job</h1><p>Build &amp; ship</p>";
    expect(htmlToText(html)).toBe("Job\nBuild & ship");
  });
  it("collapses whitespace and drops empty lines", () => {
    expect(htmlToText("<p>  a   b </p><p></p><p>c</p>")).toBe("a b\nc");
  });
});

describe("isPrivateAddress", () => {
  it.each(["127.0.0.1", "10.1.2.3", "192.168.0.5", "172.20.1.1", "169.254.169.254", "::1", "fd00::1"])(
    "blocks %s",
    (ip) => expect(isPrivateAddress(ip)).toBe(true),
  );
  it.each(["8.8.8.8", "172.32.0.1", "93.184.216.34"])("allows %s", (ip) =>
    expect(isPrivateAddress(ip)).toBe(false),
  );
});
