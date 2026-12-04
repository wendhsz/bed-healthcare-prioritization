document.getElementById("btn").addEventListener("click", () => {
  document.getElementById("output").textContent =
    "JavaScript is working inside your container.";
});

fetch("./style.css")
  .then((response) => response.text())
  .then((css) => {
    const style = document.createElement("style");
    style.type = "text/tailwindcss";
    style.textContent = css;
    document.head.appendChild(style);
  });
