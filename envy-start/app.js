(() => {
  "use strict";
  const checks = [...document.querySelectorAll(".checks input")];
  const key = "ennera-envy-access-checks";

  try {
    let saved = JSON.parse(localStorage.getItem(key));
    if (saved === null) {
      const course = JSON.parse(localStorage.getItem("ennera-envy-practice-v2"));
      if (course?.version === "2") saved = course.preparation;
    }
    for (const check of checks) check.checked = saved?.[check.id] === true;
  } catch {
    // All three checks also work when browser storage is unavailable.
  }

  document.querySelector(".checks").addEventListener("change", () => {
    const saved = Object.fromEntries(checks.map(check => [check.id, check.checked]));
    try {
      localStorage.setItem(key, JSON.stringify(saved));
    } catch {
      // The current page keeps the employee's selections.
    }
  });
})();
