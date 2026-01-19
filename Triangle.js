// Triangle.js
// Triangle shape class

class Triangle {
    constructor() {
        this.type = 'triangle';
        this.position = [0.0, 0.0];
        this.color = [1.0, 0.0, 0.0, 1.0];
        this.size = 0.1;
        this.vertices = null;  // For custom triangles in picture
    }
    
    render() {
        var rgba = this.color;
        
        // Pass the color to u_FragColor variable
        gl.uniform4f(u_FragColor, rgba[0], rgba[1], rgba[2], rgba[3]);
        
        var vertices;
        
        if (this.vertices) {
            // Use custom vertices
            vertices = new Float32Array(this.vertices);
        } else {
            // Create triangle vertices based on position and size
            var xy = this.position;
            var s = this.size / 100.0;  // Scale size
            
            // Create an equilateral triangle centered at position
            var d = s;
            vertices = new Float32Array([
                xy[0], xy[1] + d,           // Top vertex
                xy[0] - d, xy[1] - d,       // Bottom left vertex
                xy[0] + d, xy[1] - d        // Bottom right vertex
            ]);
        }
        
        var n = vertices.length / 2;  // Num vertices
        
        // Create a buffer object
        var vertexBuffer = gl.createBuffer();
        if (!vertexBuffer) {
            console.log('Failed to create the buffer object');
            return;
        }
        
        // Bind buffer object to target
        gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
        
        // Write date into buffer object
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
        
        // Assign buffer object to a_Position variable
        gl.vertexAttribPointer(a_Position, 2, gl.FLOAT, false, 0, 0);
        
        // Enable assignment to a_Position variable
        gl.enableVertexAttribArray(a_Position);
        
        // Draw triangle
        gl.drawArrays(gl.TRIANGLES, 0, n);
    }
}