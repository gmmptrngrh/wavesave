const fs = require("fs");

const url = "https://peta-maritim.bmkg.go.id/public_api/perairan";

async function fetchData() {
    const response = await fetch(url + "/I.07_Perairan Gresik - Surabaya.json");
    const data = await response.json();

    fs.writeFileSync(
        "../data/data-test.json",
        JSON.stringify(data, null, 2)
    );
}

fetchData();