const { spawn } = require('child_process');

const child = spawn('npx', ['drizzle-kit', 'push'], {
  stdio: ['pipe', 'pipe', 'inherit'],
  shell: true
});

child.stdout.on('data', (data) => {
  const output = data.toString();
  process.stdout.write(output);
  
  if (output.includes('Would you like to apply these changes') || 
      output.includes('execute current statements') || 
      output.includes('apply these changes') ||
      output.includes('?')) {
    console.log('\n--> Automatically sending "y" to the push prompt...');
    child.stdin.write('y\n');
  }
});

child.on('close', (code) => {
  console.log(`drizzle-kit push exited with code ${code}`);
  process.exit(code);
});
