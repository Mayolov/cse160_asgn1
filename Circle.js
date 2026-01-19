// Circle.js 
// Circle shape class

class Circle {
    constructor() {
        this.type = 'circle';
        this.position = [0.0, 0.0];
        this.color = [1.0, 0.0, 0.0, 1.0];
        this.size = 10.0;
        this.segments = 10;
    }
    
    render() {
        var xy = this.position;
        var rgba = this.color;
        var radius = this.size / 100.0;  // Scale size
        var segments = this.segments;
        
        // Pass color to u_FragColor variable
        gl.uniform4f(u_FragColor, rgba[0], rgba[1], rgba[2], rgba[3]);
        
        // Create vertices for circle using triangle fan
        var vertices = [];
        var angleStep = 2 * Math.PI / segments;
        
        for (var i = 0; i < segments; i++) {
            // Center point
            vertices.push(xy[0], xy[1]);
            
            // First point on circle
            var angle1 = i * angleStep;
            vertices.push(
                xy[0] + radius * Math.cos(angle1),
                xy[1] + radius * Math.sin(angle1)
            );
            
            // Second point on circle
            var angle2 = (i + 1) * angleStep;
            vertices.push(
                xy[0] + radius * Math.cos(angle2),
                xy[1] + radius * Math.sin(angle2)
            );
        }
        
        var verticesArray = new Float32Array(vertices);
        var n = verticesArray.length / 2;  // Num vertices
        
        // Create a buffer object
        var vertexBuffer = gl.createBuffer();
        if (!vertexBuffer) {
            console.log('Failed to create the buffer object');
            return;
        }
        
        // Bind buffer object to target
        gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
        
        // Write date into buffer object
        gl.bufferData(gl.ARRAY_BUFFER, verticesArray, gl.STATIC_DRAW);
        
        // Assign buffer object to a_Position variable
        gl.vertexAttribPointer(a_Position, 2, gl.FLOAT, false, 0, 0);
        
        // Enable assignment to a_Position variable
        gl.enableVertexAttribArray(a_Position);
        
        // Draw circle
        gl.drawArrays(gl.TRIANGLES, 0, n);
    }
}