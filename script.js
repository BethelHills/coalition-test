const API_URL = "https://fedskillstest.coalitiontechnologies.workers.dev";
const username = "coalition";
const password = "skills-test";

const authKey = btoa(`${username}:${password}`);

async function fetchPatients() {
  try {
    const response = await fetch(API_URL, {
      method: "GET",
      headers: {
        Authorization: `Basic ${authKey}`,
      },
    });

    if (!response.ok) {
      throw new Error("Could not fetch patient data");
    }

    const patients = await response.json();

    const jessica = patients.find((patient) => patient.name === "Jessica Taylor");

    if (!jessica) {
      throw new Error("Jessica Taylor was not found");
    }

    displayProfile(jessica);
    displayVitals(jessica);
    displayDiagnosticList(jessica);
    displayLabResults(jessica);
    displayBloodPressureChart(jessica);
  } catch (error) {
    console.error(error);
  }
}

function displayProfile(patient) {
  document.querySelector(".profile-card .profile-avatar").src =
    patient.profile_picture;
  document.querySelector(".profile-card h3").textContent = patient.name;

  const profileInfo = document.querySelectorAll(".profile-card p");

  profileInfo[0].innerHTML = `<strong>Date of Birth:</strong> ${formatDate(patient.date_of_birth)}`;
  profileInfo[1].innerHTML = `<strong>Gender:</strong> ${patient.gender}`;
  profileInfo[2].innerHTML = `<strong>Phone:</strong> ${patient.phone_number}`;
  profileInfo[3].innerHTML = `<strong>Emergency:</strong> ${patient.emergency_contact}`;
  profileInfo[4].innerHTML = `<strong>Insurance:</strong> ${patient.insurance_type}`;
}

function displayVitals(patient) {
  const latest = patient.diagnosis_history[0];

  document.querySelector(".stat-box:nth-child(1) p").textContent =
    `${latest.respiratory_rate.value} bpm`;
  document.querySelector(".stat-box:nth-child(1) span").textContent =
    latest.respiratory_rate.levels;

  document.querySelector(".stat-box:nth-child(2) p").textContent =
    `${latest.temperature.value}°F`;
  document.querySelector(".stat-box:nth-child(2) span").textContent =
    latest.temperature.levels;

  document.querySelector(".stat-box:nth-child(3) p").textContent =
    `${latest.heart_rate.value} bpm`;
  document.querySelector(".stat-box:nth-child(3) span").textContent =
    latest.heart_rate.levels;
}

function displayDiagnosticList(patient) {
  const tbody = document.querySelector("tbody");
  tbody.innerHTML = "";

  patient.diagnostic_list.forEach((diagnosis) => {
    const row = document.createElement("tr");

    row.innerHTML = `
      <td>${diagnosis.name}</td>
      <td>${diagnosis.description}</td>
      <td>${diagnosis.status}</td>
    `;

    tbody.appendChild(row);
  });
}

function displayLabResults(patient) {
  const labList = document.querySelector(".profile .card ul");
  labList.innerHTML = "";

  const items = Array.isArray(patient.lab_results)
    ? [...patient.lab_results]
    : [];
  const hasUrine = items.some(
    (r) => String(r).trim().toLowerCase() === "urine test"
  );
  if (!hasUrine) {
    items.push("Urine Test");
  }

  items.forEach((result) => {
    const item = document.createElement("li");
    item.textContent = result;
    labList.appendChild(item);
  });
}

function setBpArrow(element, levelText) {
  const text = levelText || "";
  element.classList.remove("arrow-up", "arrow-down", "arrow-neutral");
  if (/higher/i.test(text)) {
    element.classList.add("arrow-up");
  } else if (/lower/i.test(text)) {
    element.classList.add("arrow-down");
  } else {
    element.classList.add("arrow-neutral");
  }
}

function displayBloodPressureChart(patient) {
  const lastSixMonths = patient.diagnosis_history.slice(0, 6).reverse();

  const labels = lastSixMonths.map((item) => {
    return `${item.month.slice(0, 3)}, ${item.year}`;
  });

  const systolicData = lastSixMonths.map((item) => {
    return item.blood_pressure.systolic.value;
  });

  const diastolicData = lastSixMonths.map((item) => {
    return item.blood_pressure.diastolic.value;
  });

  const latest = patient.diagnosis_history[0];

  document.querySelector(".systolic-value").textContent =
    latest.blood_pressure.systolic.value;

  document.querySelector(".systolic-level").textContent =
    latest.blood_pressure.systolic.levels;

  document.querySelector(".diastolic-value").textContent =
    latest.blood_pressure.diastolic.value;

  document.querySelector(".diastolic-level").textContent =
    latest.blood_pressure.diastolic.levels;

  const systolicLegend = document.querySelector(
    ".legend-panel .legend-item:first-child"
  );
  const diastolicLegend = document.querySelector(
    ".legend-panel .legend-item:last-child"
  );

  setBpArrow(
    systolicLegend.querySelector(".level span:first-child"),
    latest.blood_pressure.systolic.levels
  );
  setBpArrow(
    diastolicLegend.querySelector(".level span:first-child"),
    latest.blood_pressure.diastolic.levels
  );

  const canvas = document.getElementById("bpChart");
  const existing = Chart.getChart(canvas);
  if (existing) {
    existing.destroy();
  }

  new Chart(canvas, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Systolic",
          data: systolicData,
          borderColor: "#E66FD2",
          backgroundColor: "#E66FD2",
          borderWidth: 3,
          tension: 0.45,
          pointRadius: 6,
          pointBorderColor: "#ffffff",
          pointBorderWidth: 2,
        },
        {
          label: "Diastolic",
          data: diastolicData,
          borderColor: "#8C6FE6",
          backgroundColor: "#8C6FE6",
          borderWidth: 3,
          tension: 0.45,
          pointRadius: 6,
          pointBorderColor: "#ffffff",
          pointBorderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
        },
      },
      scales: {
        y: {
          min: 60,
          max: 180,
          ticks: {
            stepSize: 20,
          },
        },
        x: {
          grid: {
            display: false,
          },
        },
      },
    },
  });
}

function formatDate(dateString) {
  const date = new Date(dateString);

  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

fetchPatients();

(function initPatientSearch() {
  const input = document.querySelector(".patient-search-input");
  const list = document.querySelector(".patient-list");
  if (!input || !list) return;

  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    list.querySelectorAll(".patient").forEach((row) => {
      const match = !q || row.textContent.toLowerCase().includes(q);
      row.style.display = match ? "" : "none";
    });
  });
})();
