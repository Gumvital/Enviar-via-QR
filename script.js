let base64Parts = [];
let currentPart = 0;
let receivedParts = [];

function showTab(tabId) {
  document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');
}

function copyCode(id) {
  const textarea = document.getElementById(id);
  textarea.select();
  document.execCommand("copy");
  alert("Código copiado!");
}

function splitBase64(base64, chunkSize = 1000) {
  const parts = [];
  for (let i = 0; i < base64.length; i += chunkSize) {
    parts.push(base64.slice(i, i + chunkSize));
  }
  parts.push("__FIM__"); // QR finalizador
  return parts;
}

document.getElementById('imageInput').addEventListener('change', function () {
  const file = this.files[0];
  const reader = new FileReader();
  reader.onload = function () {
    const img = new Image();
    img.onload = function () {
      document.getElementById('preview').src = reader.result;
      document.getElementById('imageCode').value = reader.result;
      base64Parts = splitBase64(reader.result, 1000);
      currentPart = 0;
      showQRPart();
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
});

function showQRPart() {
  const canvas = document.getElementById('qrCanvas');
  const status = document.getElementById('qrStatus');
  if (base64Parts.length === 0) return;
  QRCode.toCanvas(canvas, base64Parts[currentPart], function (error) {
    if (error) console.error(error);
  });
  status.innerText = `Parte ${currentPart + 1} de ${base64Parts.length}`;
}

function nextQR() {
  if (currentPart < base64Parts.length - 1) {
    currentPart++;
    showQRPart();
    if (currentPart === base64Parts.length - 1) {
      document.getElementById('finalizeBtn').disabled = false;
    }
  } else {
    alert("Todas as partes foram exibidas.");
  }
}

const video = document.getElementById('video');
navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
  .then(stream => video.srcObject = stream);

function scanPart() {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  const code = jsQR(imageData.data, canvas.width, canvas.height);
  if (code) {
    if (code.data === "__FIM__") {
      const fullCode = receivedParts.join('');
      document.getElementById('manualCode').value = fullCode;
      rebuildManual();
      alert("QR final recebido. Imagem pronta para reconstrução.");
    } else {
      receivedParts.push(code.data);
      document.getElementById('receivedStatus').innerText = `Partes recebidas: ${receivedParts.length}`;
    }
  } else {
    alert("QR não detectado.");
  }
}

function rebuildManual() {
  const code = document.getElementById('manualCode').value.trim();
  if (code) {
    const img = new Image();
    img.onload = function () {
      const canvas = document.getElementById('outputCanvas');
      canvas.width = img.width;
      canvas.height = img.height;
      canvas.getContext('2d').drawImage(img, 0, 0);
    };
        img.src = code;
  } else {
    alert("Insira um código válido.");
  }
}

function saveImage() {
  const canvas = document.getElementById('outputCanvas');
  const link = document.createElement('a');
  link.download = 'imagem_reconstruida.png';
  link.href = canvas.toDataURL();
  link.click();
}