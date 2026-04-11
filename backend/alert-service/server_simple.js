
const http = require('http');

const server = http.createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json');
    
    if (req.url === '/api/health') {
        res.writeHead(200);
        res.end(JSON.stringify({status: 'healthy', service: 'alert-service'}));
    } else if (req.url === '/') {
        res.writeHead(200);
        res.end(JSON.stringify({service: 'PulseOps Alerts', phase: 5, status: 'ready'}));
    } else if (req.url === '/api/alerts') {
        res.writeHead(200);
        res.end(JSON.stringify({alerts: [], count: 0}));
    } else {
        res.writeHead(404);
        res.end(JSON.stringify({error: 'Not found'}));
    }
});

server.listen(3002, '0.0.0.0', () => {
    console.log('✓ Alert Service running on http://0.0.0.0:3002');
});
