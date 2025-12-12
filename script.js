const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
canvas.width = 800;
canvas.height = 600;

// 變數
let depthImage = null;
let patternImg = null;
let bgScale = 1.0;
let repeats = 5;
let strength = 40;
let smooth = 2;
let brightness = 1.0;
let gamma = 1.0;

// 上傳 Depth Map
document.getElementById("depthInput").addEventListener("change", e => {
    const file = e.target.files[0];
    const img = new Image();
    img.onload = () => {
        const tempCanvas = document.createElement("canvas");
        tempCanvas.width = canvas.width;
        tempCanvas.height = canvas.height;
        const tCtx = tempCanvas.getContext("2d");
        tCtx.drawImage(img, 0, 0, tempCanvas.width, tempCanvas.height);
        depthImage = tCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
        alert("Depth map loaded!");
    };
    img.src = URL.createObjectURL(file);
});

// 上傳背景
document.getElementById("patternInput").addEventListener("change", e => {
    const file = e.target.files[0];
    const img = new Image();
    img.onload = () => {
        patternImg = img;
        alert("Background pattern loaded!");
    };
    img.src = URL.createObjectURL(file);
});

// slider 事件
document.getElementById("bgScaleSlider").addEventListener("input", e => bgScale = parseFloat(e.target.value));
document.getElementById("repeatsSlider").addEventListener("input", e => repeats = parseInt(e.target.value));
document.getElementById("strengthSlider").addEventListener("input", e => strength = parseInt(e.target.value));
document.getElementById("smoothSlider").addEventListener("input", e => smooth = parseInt(e.target.value));
document.getElementById("brightnessSlider").addEventListener("input", e => brightness = parseFloat(e.target.value));
document.getElementById("gammaSlider").addEventListener("input", e => gamma = parseFloat(e.target.value));

// 生成 stereogram
document.getElementById("generateBtn").addEventListener("click", () => {
    if(!depthImage) { alert("Upload depth map first!"); return; }
    drawStereogram();
});

// 下載圖片
document.getElementById("downloadBtn").addEventListener("click", () => {
    const link = document.createElement('a');
    link.download = 'stereogram.png';
    link.href = canvas.toDataURL();
    link.click();
});

function drawStereogram(){
    const w = canvas.width;
    const h = canvas.height;
    const stripWidth = Math.floor(w / repeats);
    const output = ctx.createImageData(w, h);

    const baseStrip = generateBaseStrip(stripWidth, h);

    for(let y=0; y<h; y++){
        for(let x=0; x<stripWidth; x++){
            const i = (y*w + x)*4;
            const j = (y*stripWidth + x)*4;
            output.data.set(baseStrip.data.slice(j,j+4), i);
        }

        for(let x=stripWidth; x<w; x++){
            // 深度值
            let depthVal = depthImage.data[(y*w + x)*4] / 255;
            depthVal = Math.pow(depthVal * brightness, gamma); // 調整亮度與Gamma
            const shift = Math.floor(depthVal * strength);
            const sourceX = x - stripWidth + shift;
            const outIdx = (y*w + x)*4;
            const srcX = (sourceX + w) % w; // 循環平鋪
            const srcIdx = (y*w + srcX)*4;
            output.data[outIdx] = output.data[srcIdx];
            output.data[outIdx+1] = output.data[srcIdx+1];
            output.data[outIdx+2] = output.data[srcIdx+2];
            output.data[outIdx+3] = 255;
        }
    }
    ctx.putImageData(output,0,0);
}

// 生成背景 strip
function generateBaseStrip(width,height){
    const strip = ctx.createImageData(width,height);
    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = patternImg ? patternImg.width : 1;
    tempCanvas.height = patternImg ? patternImg.height : 1;
    const tCtx = tempCanvas.getContext("2d");
    if(patternImg) tCtx.drawImage(patternImg,0,0);

    for(let y=0; y<height; y++){
        for(let x=0; x<width; x++){
            const i = (y*width + x)*4;
            let r=0,g=0,b=0;

            if(patternImg){
                const px = Math.floor((x*bgScale) % patternImg.width);
                const py = Math.floor((y*bgScale) % patternImg.height);
                const pixel = tCtx.getImageData(px,py,1,1).data;
                r = pixel[0]; g = pixel[1]; b = pixel[2];
            } else {
                const v = Math.random()*255;
                r = g = b = v;
            }

            strip.data[i] = r;
            strip.data[i+1] = g;
            strip.data[i+2] = b;
            strip.data[i+3] = 255;
        }
    }
    return strip;
}
