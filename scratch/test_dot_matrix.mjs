const DOT_PATTERNS = {
  '0': [
    [1,1,1,1,1],
    [1,0,0,0,1],
    [1,0,0,1,1],
    [1,0,1,0,1],
    [1,1,0,0,1],
    [1,0,0,0,1],
    [1,1,1,1,1]
  ],
  'S': [
    [0,1,1,1,1],
    [1,0,0,0,0],
    [1,1,1,1,0],
    [0,0,0,0,1],
    [0,0,0,0,1],
    [1,0,0,0,1],
    [0,1,1,1,0]
  ]
};

console.log("Dot pattern for 'S':");
DOT_PATTERNS['S'].forEach(row => {
  console.log(row.map(d => d ? "●" : "·").join(" "));
});

console.log("\nDot pattern for '0':");
DOT_PATTERNS['0'].forEach(row => {
  console.log(row.map(d => d ? "●" : "·").join(" "));
});

