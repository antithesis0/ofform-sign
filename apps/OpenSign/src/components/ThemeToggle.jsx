import { useEffect, useState } from "react";

const ThemeToggle = () => {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    // ofform: paper (light) is the brand default, so an absent preference means
    // light. Only an explicit "dark" choice opts in.
    const storedTheme = localStorage.getItem("theme");
    const dark = storedTheme === "dark";
    setIsDark(dark);
    document.documentElement.setAttribute(
      "data-theme",
      dark ? "opensigndark" : "opensigncss"
    );
  }, []);

  const handleChange = () => {
    const newTheme = !isDark;
    setIsDark(newTheme);
    if (newTheme) {
      document.documentElement.setAttribute("data-theme", "opensigndark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.setAttribute("data-theme", "opensigncss");
      localStorage.setItem("theme", "light");
    }
  };

  return (
    <>
      <input
        id="dark-mode-toggle"
        type="checkbox"
        className="op-toggle checked:[--tglbg:#B49AFF] transition-all checked:bg-white"
        checked={isDark}
        onChange={handleChange}
      />
    </>
  );
};

export default ThemeToggle;
