import smallMultiplesBarChart from "./small-multiples-bar-chart.js";

d3.csv("data/data.csv", d3.autoType).then((data) => {
  smallMultiplesBarChart({
    el: document.querySelector("#chart"),
    data,
  });
});
