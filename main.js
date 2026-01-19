// main.js 
// Main page code

// Vertex shader program
var VSHADER_SOURCE =
  'attribute vec4 a_Position;\n' +
  'uniform float u_Size;\n' +
  'void main() {\n' +
  '  gl_Position = a_Position;\n' +
  '  gl_PointSize = u_Size;\n' +
  '}\n';

// Fragment shader program
var FSHADER_SOURCE =
  'precision mediump float;\n' +
  'uniform vec4 u_FragColor;\n' +
  'void main() {\n' +
  '  gl_FragColor = u_FragColor;\n' +
  '}\n';

// Global vars
var gl;
var canvas;
var a_Position;
var u_Size;
var u_FragColor;

var shapesList = [];  // List shapes to draw

// Undo/Redo history
var undoHistory = [];  // Stack previous states
var redoHistory = [];  // Stack undone states

// Current drawing state
var currentShapeType = 'point';  // 'point', 'triangle', 'circle', 'manual-triangle', 'eraser'
var currentSize = 10;
var currentColor = [1.0, 0.0, 0.0, 1.0];  // RGBA
var currentSegments = 10;
var isEraserMode = false;  // Track if we're in eraser mode
var savedColor = null;  // Store color before eraser mode

// Manual triangle mode state
var manualTriangleVertices = [];  // Stores the clicked vertices for manual triangle

// Previous mouse position for line interpolation
var lastX = null;
var lastY = null;

function main() {
    // Setup WebGL
    setupWebGL();
    
    // Connect variables to GLSL
    connectVariablesToGLSL();
    
    // Setup UI event handlers
    setupUIHandlers();
    
    // Setup mouse event handlers
    canvas.onmousedown = handleMouseDown;
    canvas.onmousemove = handleMouseMove;
    canvas.onmouseup = handleMouseUp;
    
    // Setup keyboard shortcuts
    document.addEventListener('keydown', function(ev) {
        // Ctrl+Z for undo
        if (ev.ctrlKey && ev.key === 'z') {
            ev.preventDefault();
            undo();
        }
        // Ctrl+Y or Ctrl+Shift+Z for redo
        if (ev.ctrlKey && (ev.key === 'y' || (ev.shiftKey && ev.key === 'z'))) {
            ev.preventDefault();
            redo();
        }
    });
    
    // Initial render
    renderAllShapes();
}

function setupWebGL() {
    // Retrieve <canvas> element
    canvas = document.getElementById('webgl');
    
    // Get the rendering context for WebGL
    gl = getWebGLContext(canvas);
    if (!gl) {
        console.log('Failed to get the rendering context for WebGL');
        return;
    }
    
    // Enable blending for alpha transparency
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
}

// bug fixing
function connectVariablesToGLSL() {
    // Initialize shaders
    if (!initShaders(gl, VSHADER_SOURCE, FSHADER_SOURCE)) {
        console.log('Failed to initialize shaders.');
        return;
    }
    
    // Get the storage location of a_Position
    a_Position = gl.getAttribLocation(gl.program, 'a_Position');
    if (a_Position < 0) {
        console.log('Failed to get the storage location of a_Position');
        return;
    }
    
    // Get the storage location of u_Size
    u_Size = gl.getUniformLocation(gl.program, 'u_Size');
    if (!u_Size) {
        console.log('Failed to get the storage location of u_Size');
        return;
    }
    
    // Get the storage location of u_FragColor
    u_FragColor = gl.getUniformLocation(gl.program, 'u_FragColor');
    if (!u_FragColor) {
        console.log('Failed to get the storage location of u_FragColor');
        return;
    }
}

function renderAllShapes() {
    // Specify the color for clearing <canvas>
    gl.clearColor(0.0, 0.0, 0.0, 1.0);
    
    // Clear <canvas>
    gl.clear(gl.COLOR_BUFFER_BIT);
    
    // Draw all shapes
    var len = shapesList.length;
    for (var i = 0; i < len; i++) {
        shapesList[i].render();
    }
}

function handleMouseDown(ev) {
    // Save state before starting to draw to be able to uno
    if (currentShapeType !== 'manual-triangle') {
        saveState();
    }
    click(ev);
}

function handleMouseMove(ev) {
    // Only draw if mouse button is pressed
    if (ev.buttons == 1) {
        click(ev);
    }
}

function handleMouseUp(ev) {
    // Reset last pos when mouse is released
    lastX = null;
    lastY = null;
}

function saveState() {
    // Deep copy the current shapes list
    var stateCopy = [];
    for (var i = 0; i < shapesList.length; i++) {
        var shape = shapesList[i];
        var shapeCopy = Object.assign(Object.create(Object.getPrototypeOf(shape)), shape);
        
        // Deep copy arrays
        if (shape.position) shapeCopy.position = shape.position.slice();
        if (shape.color) shapeCopy.color = shape.color.slice();
        if (shape.vertices) shapeCopy.vertices = shape.vertices.slice();
        
        stateCopy.push(shapeCopy);
    }
    
    undoHistory.push(stateCopy);
    
    // Limit history to 50 to prevent mem issues
    if (undoHistory.length > 50) {
        undoHistory.shift();
    }
    
    // Clear redo history when new action is taken
    redoHistory = [];
}

function undo() {
    if (undoHistory.length === 0) return;
    
    // Save current state to redo history
    var currentState = [];
    for (var i = 0; i < shapesList.length; i++) {
        var shape = shapesList[i];
        var shapeCopy = Object.assign(Object.create(Object.getPrototypeOf(shape)), shape);
        
        if (shape.position) shapeCopy.position = shape.position.slice();
        if (shape.color) shapeCopy.color = shape.color.slice();
        if (shape.vertices) shapeCopy.vertices = shape.vertices.slice();
        
        currentState.push(shapeCopy);
    }
    redoHistory.push(currentState);
    
    // Restore previous state
    shapesList = undoHistory.pop();
    renderAllShapes();
}

function redo() {
    if (redoHistory.length === 0) return;
    
    // Save current state to undo history
    var currentState = [];
    for (var i = 0; i < shapesList.length; i++) {
        var shape = shapesList[i];
        var shapeCopy = Object.assign(Object.create(Object.getPrototypeOf(shape)), shape);
        
        if (shape.position) shapeCopy.position = shape.position.slice();
        if (shape.color) shapeCopy.color = shape.color.slice();
        if (shape.vertices) shapeCopy.vertices = shape.vertices.slice();
        
        currentState.push(shapeCopy);
    }
    undoHistory.push(currentState);
    
    // Restore redo state
    shapesList = redoHistory.pop();
    renderAllShapes();
}

function click(ev) {
    var x = ev.clientX;
    var y = ev.clientY;
    var rect = ev.target.getBoundingClientRect();
    
    x = ((x - rect.left) - canvas.width/2)/(canvas.width/2);
    y = (canvas.height/2 - (y - rect.top))/(canvas.height/2);
    
    // Handle manual triangle mode separately
    if (currentShapeType === 'manual-triangle') {
        handleManualTriangleClick(x, y);
        return;
    }
    
    // Reduced interpolation for better performance
    // 10 steps max
    if (lastX !== null && lastY !== null) {
        var distance = Math.sqrt((x - lastX) * (x - lastX) + (y - lastY) * (y - lastY));
        var steps = Math.min(Math.ceil(distance * 20), 10);
        
        for (var i = 0; i <= steps; i++) {
            var t = i / steps;
            var interpX = lastX + (x - lastX) * t;
            var interpY = lastY + (y - lastY) * t;
            addShape(interpX, interpY);
        }
    } else {
        addShape(x, y);
    }
    
    // Update last position
    lastX = x;
    lastY = y;
    
    // Render all shapes
    renderAllShapes();
}

function addShape(x, y) {
    var shape;
    
    if (currentShapeType === 'point') {
        shape = new Point();
        shape.position = [x, y];
        shape.color = currentColor.slice();  // Copy array
        shape.size = currentSize;
    } else if (currentShapeType === 'triangle') {
        shape = new Triangle();
        shape.position = [x, y];
        shape.color = currentColor.slice();
        shape.size = currentSize;
    } else if (currentShapeType === 'circle') {
        shape = new Circle();
        shape.position = [x, y];
        shape.color = currentColor.slice();
        shape.size = currentSize;
        shape.segments = currentSegments;
    }
    
    shapesList.push(shape);
}

function handleManualTriangleClick(x, y) {
    // Add vertex to array
    manualTriangleVertices.push(x, y);
    
    // Draw a small point to show where vertices are placed
    var marker = new Point();
    marker.position = [x, y];
    marker.color = currentColor.slice();
    marker.size = 5;
    shapesList.push(marker);
    
    // Update status message
    var vertexCount = manualTriangleVertices.length / 2;
    var statusMsg = document.getElementById('statusMessage');
    statusMsg.textContent = 'Manual Triangle Mode: Vertex ' + vertexCount + ' of 3 placed. Click to place ' + (vertexCount < 3 ? 'next vertex' : 'first vertex of new triangle') + '.';
    
    // If we have 3 vertices
    // create the triangle
    if (manualTriangleVertices.length === 6) {
        // Save state before adding triangle 
        // for first click only
        if (vertexCount === 3) {
            saveState();
        }
        
        var tri = new Triangle();
        tri.vertices = manualTriangleVertices.slice();  // Copy array
        tri.color = currentColor.slice();
        shapesList.push(tri);
        
        // Reset for next triangle
        manualTriangleVertices = [];
        statusMsg.textContent = 'Manual Triangle Mode: Triangle creatd! Click to start a new triangle.';
    } else if (vertexCount === 1) {
        // Save state when first vertex is placed
        saveState();
    }
    
    renderAllShapes();
}

function updateStatusMessage() {
    var statusMsg = document.getElementById('statusMessage');
    if (isEraserMode) {
        statusMsg.textContent = 'Eraser Mod: Drawing with background color to erase shapes.';
    } else if (currentShapeType === 'manual-triangle') {
        var vertexCount = manualTriangleVertices.length / 2;
        if (vertexCount === 0) {
            statusMsg.textContent = 'Manual Triangle Mode: Click to place first vertex.';
        } else {
            statusMsg.textContent = 'Manual Triangle Mode: Vertex ' + vertexCount + ' of 3 placed. Click to place next vertex.';
        }
    } else {
        statusMsg.textContent = '';
    }
}

function enterEraserMode() {
    isEraserMode = true;
    
    // Save current color
    savedColor = currentColor.slice();
    
    // Set color to background color 
    currentColor = [0.0, 0.0, 0.0, 1.0];
    
    // Update color sliders to show black
    document.getElementById('redSlider').value = 0;
    document.getElementById('redValue').textContent = 0;
    document.getElementById('greenSlider').value = 0;
    document.getElementById('greenValue').textContent = 0;
    document.getElementById('blueSlider').value = 0;
    document.getElementById('blueValue').textContent = 0;
    document.getElementById('alphaSlider').value = 100;
    document.getElementById('alphaValue').textContent = 100;
    
    // Default to point mode for eraser
    currentShapeType = 'point';
    manualTriangleVertices = [];
}

function exitEraserMode() {
    if (!isEraserMode) return;
    
    isEraserMode = false;
    
    // Restore previous color
    if (savedColor) {
        currentColor = savedColor.slice();
        
        // Update sliders to reflect restored color
        document.getElementById('redSlider').value = Math.round(currentColor[0] * 255);
        document.getElementById('redValue').textContent = Math.round(currentColor[0] * 255);
        document.getElementById('greenSlider').value = Math.round(currentColor[1] * 255);
        document.getElementById('greenValue').textContent = Math.round(currentColor[1] * 255);
        document.getElementById('blueSlider').value = Math.round(currentColor[2] * 255);
        document.getElementById('blueValue').textContent = Math.round(currentColor[2] * 255);
        document.getElementById('alphaSlider').value = Math.round(currentColor[3] * 100);
        document.getElementById('alphaValue').textContent = Math.round(currentColor[3] * 100);
    }
}

function setupUIHandlers() {
    // Shape type buttons
    document.getElementById('pointBtn').onclick = function() {
        currentShapeType = 'point';
        manualTriangleVertices = [];
        exitEraserMode();
        updateActiveButton(this);
        updateStatusMessage();
    };
    
    document.getElementById('triangleBtn').onclick = function() {
        currentShapeType = 'triangle';
        manualTriangleVertices = [];
        exitEraserMode();
        updateActiveButton(this);
        updateStatusMessage();
    };
    
    document.getElementById('circleBtn').onclick = function() {
        currentShapeType = 'circle';
        manualTriangleVertices = [];
        exitEraserMode();
        updateActiveButton(this);
        updateStatusMessage();
    };
    
    document.getElementById('manualTriangleBtn').onclick = function() {
        currentShapeType = 'manual-triangle';
        manualTriangleVertices = [];
        exitEraserMode();
        updateActiveButton(this);
        updateStatusMessage();
    };
    
    document.getElementById('eraserBtn').onclick = function() {
        enterEraserMode();
        updateActiveButton(this);
        updateStatusMessage();
    };
    
    // Size slider
    document.getElementById('sizeSlider').addEventListener('input', function() {
        currentSize = parseFloat(this.value);
        document.getElementById('sizeValue').textContent = currentSize;
    });
    
    // Color sliders
    document.getElementById('redSlider').addEventListener('input', function() {
        var value = parseInt(this.value);
        if (!isEraserMode) {
            currentColor[0] = value / 255.0;
        }
        document.getElementById('redValue').textContent = value;
    });
    
    document.getElementById('greenSlider').addEventListener('input', function() {
        var value = parseInt(this.value);
        if (!isEraserMode) {
            currentColor[1] = value / 255.0;
        }
        document.getElementById('greenValue').textContent = value;
    });
    
    document.getElementById('blueSlider').addEventListener('input', function() {
        var value = parseInt(this.value);
        if (!isEraserMode) {
            currentColor[2] = value / 255.0;
        }
        document.getElementById('blueValue').textContent = value;
    });
    
    document.getElementById('alphaSlider').addEventListener('input', function() {
        var value = parseInt(this.value);
        if (!isEraserMode) {
            currentColor[3] = value / 100.0;
        }
        document.getElementById('alphaValue').textContent = value;
    });
    
    // Segments slider
    document.getElementById('segmentsSlider').addEventListener('input', function() {
        currentSegments = parseInt(this.value);
        document.getElementById('segmentsValue').textContent = currentSegments;
    });
    
    // Undo button
    document.getElementById('undoBtn').onclick = function() {
        undo();
    };
    
    // Redo button
    document.getElementById('redoBtn').onclick = function() {
        redo();
    };
    
    // Clear button
    document.getElementById('clearBtn').onclick = function() {
        saveState();  // Save state before clearing for undo
        shapesList = [];
        manualTriangleVertices = [];
        renderAllShapes();
        updateStatusMessage();
    };
}

function updateActiveButton(activeBtn) {
    var buttons = document.querySelectorAll('.control-group button');
    for (var i = 0; i < buttons.length; i++) {
        if (buttons[i].id === 'clearBtn' || buttons[i].id === 'undoBtn' || buttons[i].id === 'redoBtn') continue;
        buttons[i].classList.remove('active');
    }
    activeBtn.classList.add('active');
}

// Start the page
main();