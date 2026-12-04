// ================================================================
// BUILT-IN PRESETS DATA
// ================================================================
// HOW TO ADD A NEW PRESET:
// 1. Add a new object to BUILT_IN_PRESETS below.
// 2. Give it a unique lowercase id (e.g. "yoga", "hiit").
// 3. Set isBuiltIn: true so it cannot be deleted via UI.
// 4. Fill exercises using this schema:
//    { id, name, category: "warmup"|"strength", type: "reps"|"time",
//      value: <number>, unit: "reps"|"per side"|"seconds" }
// ================================================================

const BUILT_IN_PRESETS = [
  {
    id: "running", name: "Running (Lari)", isBuiltIn: true,
    exercises: [
      { id:"warmup-fls",  name:"Forward Leg Swings",       category:"warmup",   type:"reps", value:10, unit:"reps" },
      { id:"warmup-lls",  name:"Lateral Leg Swings",       category:"warmup",   type:"reps", value:10, unit:"reps" },
      { id:"warmup-hk",   name:"High Knees",               category:"warmup",   type:"time", value:30, unit:"seconds" },
      { id:"warmup-bk",   name:"Butt Kicks",               category:"warmup",   type:"time", value:30, unit:"seconds" },
      { id:"warmup-wl",   name:"Walking Lunges",           category:"warmup",   type:"reps", value:10, unit:"reps" },
      { id:"str-bws",     name:"Bodyweight Squats",        category:"strength", type:"reps", value:15, unit:"reps" },
      { id:"str-slgb",    name:"Single-Leg Glute Bridges", category:"strength", type:"reps", value:12, unit:"per side" },
      { id:"str-cr",      name:"Calf Raises",              category:"strength", type:"reps", value:20, unit:"reps" },
      { id:"str-pl",      name:"Plank",                    category:"strength", type:"time", value:60, unit:"seconds" },
      { id:"str-spl",     name:"Side Plank",               category:"strength", type:"time", value:30, unit:"seconds" },
    ]
  },
  {
    id: "cycling", name: "Cycling / General Home", isBuiltIn: true,
    exercises: [
      { id:"warmup-ac",   name:"Arm Circles",            category:"warmup",   type:"reps", value:10, unit:"reps" },
      { id:"warmup-tt",   name:"Torso Twists",           category:"warmup",   type:"reps", value:15, unit:"reps" },
      { id:"warmup-jj",   name:"Jumping Jacks",          category:"warmup",   type:"time", value:45, unit:"seconds" },
      { id:"warmup-dqs",  name:"Dynamic Quad Stretches", category:"warmup",   type:"reps", value:10, unit:"reps" },
      { id:"str-pu",      name:"Push-Ups",               category:"strength", type:"reps", value:12, unit:"reps" },
      { id:"str-gb",      name:"Glute Bridges",          category:"strength", type:"reps", value:15, unit:"reps" },
      { id:"str-mc",      name:"Mountain Climbers",      category:"strength", type:"time", value:45, unit:"seconds" },
      { id:"str-bd",      name:"Bird-Dog",               category:"strength", type:"reps", value:12, unit:"per side" },
      { id:"str-ws",      name:"Wall Sit",               category:"strength", type:"time", value:45, unit:"seconds" },
    ]
  }
];
