import https from 'https';

https.get('https://ibb.co/rGcYFmqJ', (res) => {
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    const match = data.match(/<meta property="og:image"\s+content="([^"]+)"/i);
    if (match) {
      console.log(match[1]);
    } else {
      const imgMatch = data.match(/<img[^>]+src="([^"]+)"/g);
      console.log('og:image not found. All images:');
      console.log(imgMatch ? imgMatch.join('\n') : 'none');
    }
  });
}).on('error', (err) => {
  console.log('Error: ' + err.message);
});
