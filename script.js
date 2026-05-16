const apiDataURl = "https://peta-maritim.bmkg.go.id/public_api/perairan/";

async function fetchingPerairanList() {
    const rawPerairanList = await fetch("./data/daftar-rapi-perairan.json");
    const perairanList = await rawPerairanList.json();
    let perairanFlatList = [];

    for (const key1 in perairanList) {
        for (const key2 in perairanList[key1]) {
            perairanFlatList.push(perairanList[key1][key2]);
        }
    }

    return perairanFlatList;
}

document.addEventListener("DOMContentLoaded", async ()=>{
    const perairanList = await fetchingPerairanList();

    const divUnfocusOverlay = document.getElementById("unfocus-overlay");
    const divLoadingOverlay = document.getElementById("loading-overlay");
    const divNotification = document.getElementById("notification");
    const divSearchSuggestionBlock = document.getElementById("suggestion-block");
    const inputSearch = document.getElementById("input-search");
    const templateSuggestion = document.getElementById("suggestion-template");
    const windDirectionLogo = document.getElementById("wind-direction-logo");
    const weatherTypeLogo = document.getElementById("weather-type-logo");
    const sectionLookoutWarning = document.getElementById("section-lookout-warning");
    const tideCatColor = document.getElementById("tide-cat-color");
    const buttonClearSearch = document.getElementById("button-clear-search");
    const buttonSearch = document.getElementById("button-search");

    const dataNotifMessage = document.getElementById("data-notif-message");
    const dataNamePlace = document.getElementById("data-name-place");
    const dataValidDate = document.getElementById("data-valid-date");
    const dataAvgTide = document.getElementById("data-avg-tide");
    const dataTideCat = document.getElementById("data-tide-cat");
    const dataWeather = document.getElementById("data-weather");
    const dataWindSpeed = document.getElementById("data-wind-speed");
    const dataWindDirection = document.getElementById("data-wind-direction");
    const dataWarnText = document.getElementById("data-warn-text");
    const dataValidity = document.getElementById("data-validity");

    const areaNameRegexMatch = /^[A-Z]\.\d{2}_(.+)\.json$/;
    const avgTideNumberMatch = /(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)/;

    const parsedPerairanList = perairanList.map(item=>item.match(areaNameRegexMatch)[1]);
    const randomAreaIndex = Math.floor(Math.random() * perairanList.length);
    const windDeg = {
        "Utara": 0,
        "Timur Laut": 45,
        "Timur": 90,
        "Tenggara": 135,
        "Selatan": 180,
        "Barat Daya": 225,
        "Barat": 270,
        "Barat Laut": 315
    };
    const tideCat = [
        "tenang",
        "rendah",
        "sedang",
        "tinggi",
        "sangat-tinggi",
        "ekstrem",
        "sangat-ekstrem",
    ];
    const weatherCat = {
        "cerah siang": "sunny",
        "cerah malam": "moon_stars",
        "cerah berawan siang": "partly_cloudy_day",
        "cerah berawan malam": "partly_cloudy_night",
        "berawan": "cloud",
        "berawan tebal": "cloud",
        "asap": "foggy",
        "kabut": "foggy",
        "hujan ringan": "rainy",
        "hujan sedang": "rainy",
        "hujan lokal": "rainy",
        "hujan badai": "thunderstorm",
    };
    const getLastUpdate = "lastUpdate";

    let suggestionResult = parsedPerairanList;
    let suggestNum = 0;
    let wasOffline = false;
    let dateScriptRan = new Date();
    let lastFailedFetch = null;

    function getHoursPassed(date1, date2, hoursPassed) {
        return date2 - date2 >= hoursPassed * 60 * 60 * 1000;
    }

    async function fetchAPIData(index) {
        const lastUpdate = localStorage.getItem(getLastUpdate);
        // console.log(lastUpdate);

        if (lastUpdate === null) {
            dateScriptRan = new Date();
            localStorage.setItem(getLastUpdate, dateScriptRan.toISOString());

            return await fetchAPIData(index);
        } else {
            const lastUpdate = new Date(localStorage.getItem(getLastUpdate));

            if (getHoursPassed(Date.now(), lastUpdate.getTime(), 2)) {
                localStorage.clear();

                dateScriptRan = new Date();
                localStorage.setItem(getLastUpdate, dateScriptRan.toISOString());
            }

            if (localStorage.getItem(index) === null) {
                if (!navigator.onLine) {
                    wasOffline = true;

                    divNotification.classList.remove("hidden-anim");
                    dataNotifMessage.textContent = "Tidak dapat mengambil data. Tidak dapat terhubung ke internet.";
                    return null;
                }
                const waterAreaChunk = perairanList[index];

                const rawData = await fetch(`${apiDataURl}${waterAreaChunk}`);
                const jsonData = await rawData.json();

                localStorage.setItem(index, JSON.stringify(jsonData));

                return jsonData;
            } else {
                return JSON.parse(localStorage.getItem(index));
            }
        }
    }

    function formatStringDateToDate(stringDate) {
        return new Date(stringDate
            .replace(" ", "T")
            .replace(" UTC", ":00Z"));
    }

    function formatDate(date) {
        const year = date.getUTCFullYear();
        const month = String(date.getUTCMonth() + 1).padStart(2, "0");
        const day = String(date.getUTCDate()).padStart(2, "0");
        const hour = String(date.getUTCHours()).padStart(2, "0");
        const minute = String(date.getUTCMinutes()).padStart(2, "0");
        return `${year}-${month}-${day} ${hour}:${minute} UTC`;
    }

    function emptyData() {
        dataNamePlace.textContent = "---";
        dataValidDate.textContent = "0000-00-00 00:00 UTC";
        dataTideCat.textContent = "N/A";
        dataAvgTide.textContent = "-.-- m";
        dataWeather.textContent = "Cuaca -";
        dataWindSpeed.innerHTML = "<b>-- km/j</b>";
        dataWindDirection.innerHTML = "Arah <b>-</b>";
        weatherTypeLogo.textContent = weatherCat["berawan"];
        windDirectionLogo.style.transform = `rotate(${windDeg["Utara"]})`;
        dataWarnText.textContent = "N/A";
        sectionLookoutWarning.classList.add("hidden");

        tideCat.forEach(cat=>{
            tideCatColor.classList.remove(cat);
        });
    }

    function fillData(data) {
        const currDate = new Date();
        const dataPerDate = data["data"];

        dataNamePlace.textContent = data["name"];
        dataPerDate.forEach(data=>{
            if (formatStringDateToDate(data["valid_to"]) <= currDate) {
                const waveDescSplit = data["wave_desc"].match(avgTideNumberMatch);
                const lowWave = Number(waveDescSplit[1]);
                const highWave = Number(waveDescSplit[2]);
                const avgWindSpeed = (Number(data["wind_speed_min"]) + Number(data["wind_speed_max"])) / 2;
                const warningDesc = data["warning_desc"];
                const waveCat = data["wave_cat"]
                document.title = `WaveSave • ${data["wave_cat"]}`;
                const weather = data["weather"];
                const weatherLowercase = weather.toLowerCase();
                const weatherCatKeys = Object.keys(weatherCat);
                const nowDate = new Date();
                const nowHours = nowDate.getHours();
                const nowPeriod = nowHours >= 12 ? "pm" : "am";
                const am = "am";
                const pm = "pm";

                // console.log(data["time_desc"]);

                dataValidDate.textContent = formatDate(currDate);
                dataValidity.textContent = `${data["valid_to"]} (${data["time_desc"]})`;
                dataTideCat.textContent = waveCat;
                dataAvgTide.textContent = `${((lowWave + highWave) / 2).toFixed(2)} m`;
                dataWeather.innerHTML = `<b>${weather}</b>`;
                dataWindSpeed.innerHTML = `<b>${avgWindSpeed.toFixed(1)} km/j</b>`;
                dataWindDirection.innerHTML = `Arah <b>${data["wind_from"]}</b>`;
                windDirectionLogo.style.transform = `rotate(${windDeg[data["wind_from"]] + 180}deg)`;

                if (weatherCatKeys.includes(weatherLowercase)) {
                    weatherTypeLogo.textContent = weatherCat[weatherLowercase];
                } else {
                    const weatherExceptions = ["cerah", "cerah berawan"];

                    if (weatherExceptions.includes(weatherLowercase)) {
                        if (nowPeriod === am) {
                            weatherTypeLogo.textContent = weatherCat[`${weatherLowercase} siang`];
                        } else {
                            weatherTypeLogo.textContent = weatherCat[`${weatherLowercase} malam`];
                        }
                    } else {
                        weatherTypeLogo.textContent = "cloud";
                    }
                }

                tideCat.forEach(cat=>{
                    tideCatColor.classList.remove(cat);
                });

                tideCatColor.classList.add(waveCat.replaceAll(" ", "-").toLowerCase());

                if (warningDesc !== "NIL") {
                    sectionLookoutWarning.classList.remove("hidden");
                    dataWarnText.textContent = data["warning_desc"];
                } else {
                    dataWarnText.textContent = "N/A";
                    sectionLookoutWarning.classList.add("hidden");
                }
            }
        });
    }

    async function fetchFillData(item) {
        divLoadingOverlay.classList.remove("hidden");

        const placeData = await fetchAPIData(item);

        if (placeData === null) {
            divLoadingOverlay.classList.add("hidden");

            lastFailedFetch = item;

            return;
        }

        fillData(placeData);
        lastFailedFetch = null;

        divLoadingOverlay.classList.add("hidden");
    }

    function buildSuggestion() {
        divSearchSuggestionBlock.innerHTML = "";

        for (const [i, item] of suggestionResult.entries()) {
            const itemIndexOnList = parsedPerairanList.indexOf(item);

            const clone = templateSuggestion.content.cloneNode(true);
            const suggestionBlock = clone.querySelector(".suggestion");
            const button = clone.querySelector(".button-suggest");
            const descriptor = clone.querySelector(".suggest-description");

            descriptor.textContent = item;

            if (i === suggestNum) suggestionBlock.classList.add("focus");

            button.addEventListener("click", async ()=>{
                inputSearch.value = descriptor.textContent;

                suggestNum = i;
                buttonClearSearch.classList.remove("hidden");
                divSearchSuggestionBlock.classList.add("hidden");
                divUnfocusOverlay.classList.add("hidden");

                await fetchFillData(itemIndexOnList);
            }, true);

            divSearchSuggestionBlock.appendChild(clone);
        }
    }

    function showOffline() {
        wasOffline = true;

        divNotification.classList.remove("hidden-anim");
        dataNotifMessage.textContent = "Tidak dapat terhubung ke internet.";
    }

    // ---

    if (!navigator.onLine) showOffline();

    const randomPlaceholderName = parsedPerairanList[randomAreaIndex];
    inputSearch.placeholder = randomPlaceholderName;
    localStorage.setItem(getLastUpdate, dateScriptRan.toISOString());

    // ---

    window.addEventListener("offline", ()=>{
        showOffline();
    });

    window.addEventListener("online", async ()=>{
        if (wasOffline) {
            wasOffline = false;

            dataNotifMessage.textContent = "Koneksi kembali."

            if (
                lastFailedFetch !== null &&
                inputSearch.value === parsedPerairanList[lastFailedFetch]
            ) {
                await fetchFillData(lastFailedFetch);
            } else {
                lastFailedFetch = null;
            }

            setTimeout(()=>{
                divNotification.classList.add("hidden-anim");
            }, 2000);
        }
    });

    document.addEventListener("click", (event)=>{
        // console.log(event.target);
    });

    inputSearch.addEventListener("focus", ()=>{
        if (inputSearch.value === "") {
            buttonClearSearch.classList.add("hidden")
        } else {
            buttonClearSearch.classList.remove("hidden")
        }

        divSearchSuggestionBlock.classList.remove("hidden");
        divUnfocusOverlay.classList.remove("hidden");

        buildSuggestion();

        const suggestDivs = divSearchSuggestionBlock.querySelectorAll(".suggestion");

        suggestDivs[suggestNum].scrollIntoView({
            block: "nearest",
            behavior: "smooth",
        });
    });

    inputSearch.addEventListener("input", ()=>{
        const query = inputSearch.value.toLowerCase();

        if (inputSearch.value === "") {
            buttonClearSearch.classList.add("hidden")
        } else {
            buttonClearSearch.classList.remove("hidden")
        }

        suggestionResult = parsedPerairanList.filter(
            item=>item.toLowerCase().includes(query)
        );

        divSearchSuggestionBlock.innerHTML = "";

        suggestNum = 0;
        buildSuggestion();
    });

    inputSearch.addEventListener("keydown", (key)=>{
        if (key.key === "Enter") {
            if (suggestionResult.length > 0) {
                const suggestButtons = divSearchSuggestionBlock.querySelectorAll("button");

                suggestButtons[suggestNum].click();
                inputSearch.value = suggestionResult[suggestNum];

                inputSearch.blur();
                divSearchSuggestionBlock.classList.add("hidden");
                divUnfocusOverlay.classList.add("hidden");
            }
        } else if (key.key === "Escape") {
            inputSearch.blur();
            divSearchSuggestionBlock.classList.add("hidden");
            divUnfocusOverlay.classList.add("hidden");
        } else if (key.shiftKey && key.key === "Tab") {
            key.preventDefault();

            const suggestDivs = divSearchSuggestionBlock.querySelectorAll(".suggestion");

            suggestDivs[suggestNum].classList.remove("focus");

            suggestNum--;

            if (suggestNum < 0) {
                suggestNum = suggestionResult.length - 1;
            }

            suggestDivs[suggestNum].classList.add("focus");

            suggestDivs[suggestNum].scrollIntoView({
                block: "nearest",
                behavior: "smooth",
            });
        } else if (key.key === "Tab") {
            key.preventDefault();

            const suggestDivs = divSearchSuggestionBlock.querySelectorAll(".suggestion");

            suggestDivs[suggestNum].classList.remove("focus");

            suggestNum++;

            if (suggestNum >= suggestionResult.length) {
                suggestNum -= suggestionResult.length;
            }

            suggestDivs[suggestNum].classList.add("focus");

            suggestDivs[suggestNum].scrollIntoView({
                block: "nearest",
                behavior: "smooth",
            });
        } else if (key.key === "ArrowDown") {
            key.preventDefault();

            const suggestDivs = divSearchSuggestionBlock.querySelectorAll(".suggestion");

            suggestDivs[suggestNum].classList.remove("focus");

            suggestNum++;

            if (suggestNum >= suggestionResult.length) {
                suggestNum -= suggestionResult.length;
            }

            suggestDivs[suggestNum].classList.add("focus");

            suggestDivs[suggestNum].scrollIntoView({
                block: "nearest",
                behavior: "smooth",
            });
        } else if (key.key === "ArrowUp") {
            key.preventDefault();

            const suggestDivs = divSearchSuggestionBlock.querySelectorAll(".suggestion");

            suggestDivs[suggestNum].classList.remove("focus");

            suggestNum--;

            if (suggestNum < 0) {
                suggestNum = suggestionResult.length - 1;
            }

            console.log(suggestNum);

            suggestDivs[suggestNum].classList.add("focus");

            suggestDivs[suggestNum].scrollIntoView({
                block: "nearest",
                behavior: "smooth",
            });
        } else {
            // console.log(key.key);
        }
    });

    divUnfocusOverlay.addEventListener("click", ()=>{
        inputSearch.blur();
        divSearchSuggestionBlock.classList.add("hidden");
        divUnfocusOverlay.classList.add("hidden");
    });

    divSearchSuggestionBlock.addEventListener("mouseenter", ()=>{
        divSearchSuggestionBlock.classList.remove("hidden");
        divUnfocusOverlay.classList.remove("hidden");
    });

    divSearchSuggestionBlock.addEventListener("keydown", (key)=>{
        console.log(key);
        if (key.key === "Escape") {
            inputSearch.blur();
            divSearchSuggestionBlock.classList.add("hidden");
            divUnfocusOverlay.classList.add("hidden");
        }
    });

    buttonClearSearch.addEventListener("click", ()=>{
        inputSearch.value = "";
        buttonClearSearch.classList.add("hidden");
        suggestionResult = parsedPerairanList;
        divSearchSuggestionBlock.innerHTML = "";

        suggestNum = 0;
        buildSuggestion();

        const suggestDivs = divSearchSuggestionBlock.querySelectorAll(".suggestion");
        suggestDivs[suggestNum].scrollIntoView({
            block: "nearest",
            behavior: "smooth",
        });

        // emptyData();
    });
});
