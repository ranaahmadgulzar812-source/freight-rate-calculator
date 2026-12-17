"use strict";

const MAX_DISTANCE = 100000; // miles
const MAX_RATE = 1000; // USD per mile

const form = document.getElementById("calculator");
const distanceInput = document.getElementById("distance");
const rateInput = document.getElementById("rate");
const errorText = document.getElementById("error");
const totalOutput = document.getElementById("total");
const breakdownText = document.getElementById("breakdown");

// Accepts 1250, 1,250, 2.45 or .95 (up to 4 decimal places).
const NUMBER_PATTERN = /^(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{0,4})?|\.\d{1,4})$/;

// Returns the value as a whole number of ten-thousandths, so that
// money math is exact (no floating-point rounding errors).
function readField(input, label, max) {
  const text = input.value.trim();

  if (text === "") {
    return { error: `Enter the ${label}.` };
  }
  if (!NUMBER_PATTERN.test(text)) {
    return { error: `The ${label} must be a positive number with up to 4 decimals.` };
  }

  const plain = text.replace(/,/g, "");
  const number = Number(plain);

  if (number <= 0) {
    return { error: `The ${label} must be greater than zero.` };
  }
  if (number > max) {
    return { error: `The ${label} cannot exceed ${max.toLocaleString("en-US")}.` };
  }

  const [whole, fraction = ""] = plain.split(".");
  return { number, scaled: BigInt((whole || "0") + fraction.padEnd(4, "0")) };
}

// Multiplies the two scaled values and rounds half up to the nearest cent.
function formatTotal(distanceScaled, rateScaled) {
  const cents = (distanceScaled * rateScaled + 500000n) / 1000000n;
  const dollars = (cents / 100n).toLocaleString("en-US");
  const remainder = String(cents % 100n).padStart(2, "0");
  return `$${dollars}.${remainder}`;
}

function resetResult() {
  errorText.textContent = "";
  distanceInput.removeAttribute("aria-invalid");
  rateInput.removeAttribute("aria-invalid");
  totalOutput.textContent = "$0.00";
  breakdownText.textContent = "Enter distance and rate to begin.";
}

function showError(input, message) {
  errorText.textContent = message;
  input.setAttribute("aria-invalid", "true");
  input.focus();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  resetResult();

  const distance = readField(distanceInput, "distance", MAX_DISTANCE);
  if (distance.error) {
    showError(distanceInput, distance.error);
    return;
  }

  const rate = readField(rateInput, "rate per mile", MAX_RATE);
  if (rate.error) {
    showError(rateInput, rate.error);
    return;
  }

  const miles = distance.number.toLocaleString("en-US", { maximumFractionDigits: 4 });
  const perMile = rate.number.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4
  });

  totalOutput.textContent = formatTotal(distance.scaled, rate.scaled);
  breakdownText.textContent = `${miles} miles × $${perMile} per mile`;
});

// The browser empties the fields itself; this clears everything else.
form.addEventListener("reset", () => {
  resetResult();
  distanceInput.focus();
});

// Never leave an old total on screen after the inputs change.
form.addEventListener("input", resetResult);