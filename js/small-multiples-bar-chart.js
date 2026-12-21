export default function smallMultiplesBarChart({ el, data }) {
  const keyColumn = data.columns[0];
  const valueColumns = data.columns.slice(1);

  const sortArrowSize = 8;

  let sortBy = valueColumns[0];

  const formatValue = d3.format(".1%");

  const columns = [
    {
      name: keyColumn,
      type: "text",
      sortable: false,
    },
    ...valueColumns.map((valueColumn) => ({
      name: valueColumn,
      type: "bar",
      sortable: true,
      renderer: renderBar,
    })),
  ];

  const x = d3
    .scaleLinear()
    .domain([
      0,
      d3.max(data, (d) =>
        d3.max(valueColumns, (valueColumn) => d[valueColumn]),
      ),
    ]);

  const container = d3.select(el).classed("small-multiples-bar-chart", true);
  const table = container.append("table");
  const caption = table.append("caption").attr("class", "sr-only");
  const theadRow = table.append("thead").append("tr");
  const tbody = table.append("tbody");

  const styles = getComputedStyle(el);

  renderCaption();
  renderHeader();

  new ResizeObserver(resized).observe(table.node());

  function renderCaption() {
    caption.text(
      `Table with ${data.columns.length} columns and ${data.length} rows of data. Sorted descending by column ${sortBy} (column headers with buttons are sortable)`,
    );
  }

  function renderHeader() {
    theadRow
      .selectChildren()
      .data(columns)
      .join((enter) =>
        enter
          .append("th")
          .call((th) =>
            th
              .filter((d) => !d.sortable)
              .style(
                "width",
                (d) =>
                  measureTextWidth(
                    data.map((e) => e[keyColumn]),
                    `${styles.fontSize} ${styles.fontFamily}`,
                  ) + "px",
              )
              .append("span")
              .attr("class", "column-title")
              .text((d) => d.name),
          )
          .call((th) =>
            th
              .filter((d) => d.sortable)
              .append("button")
              .call((button) =>
                button
                  .append("span")
                  .attr("class", "column-title")
                  .text((d) => d.name)
                  .on("click", sort),
              ),
          ),
      )
      .select("button")
      .selectChildren(".column-sort")
      .data((d) => (d.name === sortBy ? [0] : []))
      .join((enter) =>
        enter
          .append("span")
          .attr("class", "column-sort")
          .append("svg")
          .attr("width", sortArrowSize)
          .attr("height", sortArrowSize)
          .append("path")
          .attr("fill", "currentColor")
          .attr(
            "d",
            `M0,${sortArrowSize} L ${sortArrowSize / 2},0 L${sortArrowSize},${sortArrowSize} Z`,
          )
          .attr(
            "transform",
            `translate(0,${sortArrowSize / 2}) scale(1, -1) translate(0,-${sortArrowSize / 2})`,
          ),
      );
  }

  function renderBody() {
    const tr = tbody
      .selectChildren()
      .data(data, (d) => d[keyColumn])
      .join((enter) => enter.append("tr"));

    const td = tr
      .selectChildren()
      .data(
        (d) => columns.map((column) => ({ column, d })),
        (d) => d.name,
      )
      .join((enter) =>
        enter
          .append("td")
          .attr("data-type", ({ column }) => column.type)
          .text(({ column, d }) => (column.renderer ? "" : d[column.name])),
      );

    td.filter(({ column }) => column.renderer).each(function ({ column }) {
      d3.select(this).call(column.renderer);
    });
  }

  function renderBar(td) {
    const bar = td
      .selectChildren(".bar")
      .data((d) => [d])
      .join((enter) =>
        enter
          .append("div")
          .attr("class", "bar")
          .call((div) => div.append("div").attr("class", "bar__track"))
          .call((div) =>
            div
              .append("div")
              .attr("class", "bar__fill")
              .append("div")
              .attr("class", "bar__label")
              .text(({ column, d }) => formatValue(d[column.name]))
              .each(function (e) {
                e.labelWidth = this.getBoundingClientRect().width;
              }),
          )
          .call((div) =>
            div
              .append("div")
              .attr("class", "bar__ref")
              .style("width", sortArrowSize + "px")
              .style("height", sortArrowSize + "px")
              .append("svg")
              .attr("width", sortArrowSize)
              .attr("height", sortArrowSize)
              .append("path")
              .attr("fill", "currentColor")
              .attr(
                "d",
                `M0,${sortArrowSize} L ${sortArrowSize / 2},0 L${sortArrowSize},${sortArrowSize} Z`,
              )
              .attr(
                "transform",
                `translate(0,${sortArrowSize / 2}) scale(1, -1) translate(0,-${sortArrowSize / 2})`,
              ),
          ),
      );

    bar
      .select(".bar__fill")
      .style(
        "width",
        ({ column, d }) => `${(x(d[column.name]) / x.range()[1]) * 100}%`,
      )
      .select(".bar__label")
      .classed(
        "outside",
        ({ column, d, labelWidth }) => labelWidth + 8 > x(d[column.name]),
      );

    bar
      .select(".bar__ref")
      .style(
        "left",
        ({ d }) =>
          `calc(${(x(d[sortBy]) / x.range()[1]) * 100}% - ${sortArrowSize / 2}px)`,
      );
  }

  function resized() {
    const cellWidth =
      theadRow.select("th:not(:first-child)").node().clientWidth -
      parseFloat(styles.getPropertyValue("--cell-padding-left")) -
      parseFloat(styles.getPropertyValue("--cell-padding-right"));

    x.range([0, cellWidth]);

    renderBody();
  }

  function sort(_, d) {
    if (sortBy === d.name) return;
    sortBy = d.name;

    data.sort((a, b) => d3.descending(a[sortBy], b[sortBy]));

    renderCaption();
    renderHeader();
    renderBody();
  }

  function measureTextWidth(text, font) {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    context.font = font;
    if (Array.isArray(text)) {
      return Math.max(
        ...text.map((t) => Math.ceil(context.measureText(t).width)),
      );
    } else {
      return Math.ceil(context.measureText(text).width);
    }
  }
}
