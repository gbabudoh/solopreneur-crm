// Simple test component to check if React is working
function App() {
  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h1 style={{ color: '#ef4444' }}>Solopreneur CRM</h1>
      <p>If you can see this, React is working!</p>
      <div style={{ 
        background: '#f3f4f6', 
        padding: '20px', 
        borderRadius: '8px',
        marginTop: '20px'
      }}>
        <h2>Test Status:</h2>
        <ul>
          <li>✅ React is working</li>
          <li>✅ TypeScript is working</li>
          <li>✅ Vite is working</li>
        </ul>
      </div>
    </div>
  );
}

export default App;
