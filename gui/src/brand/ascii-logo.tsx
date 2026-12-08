import { useEffect, useState } from "react";
import { ASCII_LOGO } from "./a008-ascii.js";
import {
  APP_THEME_ATTRIBUTE,
  parseAppThemeId,
  type AppThemeId,
} from "./theme.js";

const ART = ASCII_LOGO.replace(/^\n/u, "").replace(/\n$/u, "");

interface ThemeLogo {
  readonly src: string;
  readonly alt: string;
  readonly className: string;
}

export function themeLogoFor(theme: AppThemeId): ThemeLogo | undefined {
  if (theme === "cyberpunk") {
    return {
      src: "/logo_cyberpunk.png",
      alt: "Cyberpunk Logo",
      className: "a008-cyberpunk-logo",
    };
  }
  if (theme === "deep-space") {
    return {
      src: "/logo_space.png",
      alt: "Deep Space Logo",
      className: "a008-space-logo",
    };
  }
  return undefined;
}

/** Decorative empty-chat mark. Supports theme-based logo switching. */
export function AsciiLogo() {
  const [theme, setTheme] = useState<AppThemeId>("neutral");

  useEffect(() => {
    const root = document.documentElement;
    const checkTheme = () => {
      setTheme(parseAppThemeId(root.getAttribute(APP_THEME_ATTRIBUTE)));
    };

    checkTheme();
    const observer = new MutationObserver(checkTheme);
    observer.observe(root, {
      attributes: true,
      attributeFilter: [APP_THEME_ATTRIBUTE],
    });
    return () => observer.disconnect();
  }, []);

  const logo = themeLogoFor(theme);
  if (logo !== undefined) {
    return (
      <div className="a008-empty-logo-wrap">
        <img
          className={logo.className}
          src={logo.src}
          alt={logo.alt}
          style={{ width: "100%", height: "auto", display: "block" }}
        />
      </div>
    );
  }

  return (
    <div className="a008-empty-logo-wrap">
      <pre className="a008-empty-logo" aria-hidden="true">
        {ART}
      </pre>
    </div>
  );
}