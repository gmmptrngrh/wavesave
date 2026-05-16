const fs = require("fs");

async function fetchData(
    url,
    fileOut,
) {
    const response = await fetch(url);
    const data = await response.json();

    fs.writeFileSync(
        fileOut,
        JSON.stringify(data, null, 2)
    );
}

function getDaftarPerairanBMKG(
        fileIn = "../data/daftar-mentah-perairan.json",
        fileOut = "../data/daftar-perairan.json",
    ) {
    const raw = fs.readFileSync(
        fileIn,
        "utf8"
    );

    const data = JSON.parse(raw);

    let perairanList = [];

    data.files.forEach((area)=>{
        perairanList.push(area.name);
    });

    fs.writeFileSync(
        fileOut,
        JSON.stringify(perairanList, null, 2)
    );
}

function orderDaftarPerairanBMKG(
    fileIn = "../data/daftar-perairan.json",
    fileOut = "../data/daftar-rapi-perairan.json"
) {
    const file = fs.readFileSync(
        fileIn,
        "utf8"
    );

    const data = JSON.parse(file);
    const dataTable = {};

    data.forEach((area)=>{
        const match = area.match(/^([A-Z])\.(\d+)_.*\.json$/);

        if (match) {
            const asciiCarry = 64;
            const letter = match[1];
            const number = parseInt(match[2]);

            const letterNum = letter.charCodeAt(0) - asciiCarry;
            if (!(letterNum in dataTable)) {
                dataTable[letterNum] = {};
            }
            dataTable[letterNum][number] = area;
        }
    });

    fs.writeFileSync(
        fileOut,
        JSON.stringify(dataTable, null, 2)
    );
}