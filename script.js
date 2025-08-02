const margin = { top: 50, right: 50, bottom: 100, left: 100 };

const container = d3.select("#viz").node();
const containerWidth = container ? container.offsetWidth : 1200;
const width = Math.min(1200, containerWidth - margin.left - margin.right - 50);
const height = Math.min(600, width * 0.5);

const years = ["2020", "2021", "2022", "2023"];

const sceneData = {
  "2020": {
    title: "The Year Everything Started",
    description: "We watched in real-time as COVID-19 spread across the country.",
    color: "#2c3e50",
    annotation: {
      title: "The First Wave Hits",
      label: "Cases started climbing in March and never really stopped. By the end of the year, there was a winter surge that overwhelmed hospitals across the country.",
      position: { dx: 80, dy: -100 }
    }
  },
  "2021": {
    title: "Delta Strikes",
    description: "This variant was more contagious and more severe than anything we have seen before.",
    color: "#2c3e50",
    annotation: {
      title: "The Delta Surge",
      label: "This variant was so contagious that cases soared to new heights. Hospitals filled up again.",
      position: { dx: 80, dy: -100 }
    }
  },
  "2022": {
    title: "Omicron Takes Over",
    description: "This variant was incredibly contagious, but it usually wasn't as severe.",
    color: "#2c3e50",
    annotation: {
      title: "The Omicron Surge",
      label: "Cases exploded in January. While highly contagious, most people had milder symptoms than with previous variants.",
      position: { dx: -80, dy: 120 }
    }
  },
  "2023": {
    title: "Learning to Live With It",
    description: "COVID-19 had become part of our new normal. Cases still rose and fell, but the panic was gone. We learned to live with this virus.",
    color: "#2c3e50",
    annotation: {
      title: "The New Normal",
      label: "Cases follow seasonal patterns now, like the flu. We still get waves, but they're more manageable. The pandemic was over, but COVID was here to stay.",
      position: { dx: -80, dy: 120 }
    }
  }
};

let currentScene = 0;

const svg = d3.select("#viz").append("svg")
  .attr("width", "100%")
  .attr("height", height + margin.top + margin.bottom)
  .attr("viewBox", `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`)
  .attr("preserveAspectRatio", "xMidYMid meet");

const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

const x = d3.scaleTime().range([0, width]);
const y = d3.scaleLinear().range([height, 0]);

const lines = d3.line()
  .x(d => x(d.date))
  .y(d => y(d.cases))
  .curve(d3.curveMonotoneX);

const tooltip = d3.select("#viz").append("div").attr("class", "tooltip");
const annotationGroup = g.append("g");

svg.append("text")
  .attr("x", (width + margin.left + margin.right) / 2)
  .attr("y", 25)
  .attr("text-anchor", "middle")
  .style("font-size", "20px")
  .style("font-weight", "500")
  .style("fill", "#2c3e50")
  .text("How COVID-19 Cases Grew in the U.S.");

d3.csv("https://raw.githubusercontent.com/nytimes/covid-19-data/master/us.csv").then(rawData => {
  const data = rawData.map(d => ({
    date: d3.timeParse("%Y-%m-%d")(d.date),
    cases: +d.cases
  }));

  const maxDate = d3.max(data, d => d.date);
  const minDate = d3.min(data, d => d.date);

  x.domain([minDate, maxDate]);
  y.domain([0, d3.max(data, d => d.cases)]);

  g.append("g")
    .attr("class", "x-axis")
    .attr("transform", `translate(0,${height})`)
    .call(d3.axisBottom(x).ticks(d3.timeYear.every(1)).tickFormat(d3.timeFormat("%Y")))
    .call(g => g.select(".domain").remove())
    .call(g => g.selectAll(".tick line").remove());

  g.append("g")
    .attr("class", "y-axis")
    .call(d3.axisLeft(y).tickFormat(d3.format(",")))
    .call(g => g.select(".domain").remove())
    .call(g => g.selectAll(".tick line").remove());

  g.append("text")
    .attr("transform", "rotate(-90)")
    .attr("y", 0 - margin.left + 20)
    .attr("x", 0 - (height / 2))
    .attr("dy", "1em")
    .style("text-anchor", "middle")
    .style("font-size", "10px")
    .style("font-weight", "500")
    .style("fill", "#7f8c8d")
    .text("Total Cases (millions)");

  g.append("text")
    .attr("transform", `translate(${width / 2}, ${height + margin.top + 20})`)
    .style("text-anchor", "middle")
    .style("font-size", "10px")
    .style("font-weight", "500")
    .style("fill", "#7f8c8d")
    .text("Time");

  g.append("g")
    .attr("class", "grid")
    .call(d3.axisLeft(y)
      .tickSize(-width)
      .tickFormat("")
    )
    .style("stroke-dasharray", "5,5")
    .style("opacity", 0.5);

  const pastPath = g.append("path")
    .attr("fill", "none")
    .attr("stroke", "#bdc3c7")
    .attr("stroke-width", 2)
    .style("opacity", 0.5);

  const currentPath = g.append("path")
    .attr("fill", "none")
    .attr("stroke-width", 5);

  const overlay = g.append("rect")
    .attr("width", width)
    .attr("height", height)
    .attr("fill", "none")
    .attr("pointer-events", "all");

  const circle = g.append("circle")
    .attr("r", 5)
    .attr("fill", "#e74c3c")
    .attr("stroke", "white")
    .attr("stroke-width", 1)
    .style("opacity", 0);

  const makeAnnotations = d3.annotation()
    .type(d3.annotationCalloutElbow)
    .accessors({
      x: d => x(d.date),
      y: d => y(d.cases)
    })
    .annotations([]);

  let filteredData = [];

  function updateScene() {
    const currentYear = years[currentScene];
    const sceneInfo = sceneData[currentYear];
    
    d3.select("#scene-title").text(sceneInfo.title);
    d3.select("#scene-description").text(sceneInfo.description);
    
    d3.selectAll(".slide-btn").classed("active", (_, i) => i === currentScene);

    const currentYearStart = new Date(`${currentYear}-01-01`);
    const currentYearEnd = (currentYear === "2023") ? maxDate : new Date(`${currentYear}-12-31`);

    filteredData = data.filter(d => d.date <= currentYearEnd);

    const pastData = filteredData.filter(d => d.date < currentYearStart);
    const currentData = filteredData.filter(d => d.date >= currentYearStart && d.date <= currentYearEnd);

    pastPath.datum(pastData)
      .transition()
      .duration(1000)
      .attr("d", lines);

    currentPath.datum(currentData)
      .transition()
      .duration(1000)
      .attr("stroke", "#2c3e50")
      .attr("d", lines);

    annotationGroup.selectAll("*").remove();

    if (filteredData.length) {
      const last = currentData[currentData.length - 1] || pastData[pastData.length - 1];

      makeAnnotations.annotations([{
        note: {
          title: sceneInfo.annotation.title,
          label: sceneInfo.annotation.label,
          wrap: 200,
          padding: 10
        },
        data: last,
        dx: sceneInfo.annotation.position.dx,
        dy: sceneInfo.annotation.position.dy,
        subject: { 
          radius: 10,
          radiusPadding: 5
        },
        type: d3.annotationCalloutElbow,
        connector: { end: "arrow" }
      }]);

      annotationGroup.call(makeAnnotations);
    }

    circle.style("opacity", 0);
    tooltip.style("opacity", 0);
  }

  function showTooltip(event) {
    const [mouseX] = d3.pointer(event);
    const hoveredDate = x.invert(mouseX);
    const i = d3.bisector(d => d.date).left(filteredData, hoveredDate, 1);

    const previous = filteredData[i - 1];
    const next = filteredData[i];
    const closest = (!previous || !next)
      ? previous || next
      : (hoveredDate - previous.date < next.date - hoveredDate ? previous : next);

    if (closest) {
      circle
        .attr("cx", x(closest.date))
        .attr("cy", y(closest.cases))
        .attr("fill", "#2c3e50")
        .style("opacity", 1);

      tooltip
        .style("opacity", 1)
        .style("left", `${event.pageX + 10}px`)
        .style("top", `${event.pageY - 10}px`)
        .html(`
          <strong>${d3.timeFormat("%B %d, %Y")(closest.date)}</strong><br/>
          <strong>Total cases:</strong> ${d3.format(",")(closest.cases)}<br/>
          <em>${years[currentScene]} - ${sceneData[years[currentScene]].title}</em>
        `);
    }
  }

  function hideTooltip() {
    circle.style("opacity", 0);
    tooltip.style("opacity", 0);
  }

  overlay
    .on("mousemove", showTooltip)
    .on("mouseout", hideTooltip);

  d3.select("#nextBtn").on("click", () => {
    if (currentScene < years.length - 1) {
      currentScene++;
      updateScene();
    }
  });

  d3.select("#prevBtn").on("click", () => {
    if (currentScene > 0) {
      currentScene--;
      updateScene();
    }
  });

  d3.selectAll(".slide-btn").on("click", function() {
    currentScene = parseInt(this.getAttribute("data-scene"));
    updateScene();
  });

  updateScene();
});
