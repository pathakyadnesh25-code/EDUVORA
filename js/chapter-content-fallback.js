/* EDUVORA — Chapter fallback content library
 * Local learning resources for initialized Physics chapters 1–8.
 * Chapters 9–13 keep their dedicated content modules.
 * All practice items here are original, never labelled as authentic PYQs.
 */
(() => {
  "use strict";
  const packs = {
    "units-and-measurements": {
      notes: [
        ["1. Physical quantities and SI units","<p>Physics describes nature using measurable physical quantities. A physical quantity is written as a numerical value multiplied by a unit. The SI base quantities are length, mass, time, electric current, thermodynamic temperature, amount of substance and luminous intensity.</p><p>Derived quantities are combinations of base quantities. For example, velocity has dimension [LT⁻¹], force [MLT⁻²] and energy [ML²T⁻²]. Always carry units through a calculation.</p>"],
        ["2. Dimensions and dimensional formulae","<p>A dimensional formula expresses a quantity in terms of powers of fundamental dimensions M, L, T, I and Θ. Dimensional analysis checks whether an equation is dimensionally homogeneous and helps derive relations up to a dimensionless constant.</p><p>Arguments of trigonometric, exponential and logarithmic functions must be dimensionless. Quantities with identical dimensions need not represent the same physical concept.</p>"],
        ["3. Significant figures","<p>Significant figures communicate measurement precision. All non-zero digits are significant; zeros between non-zero digits are significant; leading zeros are not. In multiplication and division, retain the least number of significant figures among the inputs.</p><p>In addition and subtraction, round according to the least precise decimal place. Avoid rounding intermediate values too early.</p>"],
        ["4. Errors in measurement","<p>Absolute error is the magnitude of the difference between a measured value and the accepted or mean value. Relative error is absolute error divided by the magnitude of the reference value; percentage error is relative error multiplied by 100.</p><p>For independent small errors, relative errors add in products and quotients. If z = xⁿ, the maximum fractional error in z is |n| times the fractional error in x.</p>"],
        ["5. Vernier calipers and screw gauge","<p>A vernier caliper uses the difference between one main-scale division and one vernier-scale division as its least count. Reading = main-scale reading + (coinciding vernier division × least count), with zero correction applied.</p><p>A screw gauge has least count = pitch / number of circular-scale divisions. Check zero error before taking readings and avoid excessive pressure on the object.</p>"],
        ["6. Vectors, scalars and measurement strategy","<p>Scalars have magnitude only; vectors have magnitude and direction. A vector can be resolved into perpendicular components. Dimensional analysis cannot determine dimensionless numerical constants or distinguish quantities with the same dimensions.</p><p>For every numerical problem, convert to SI units, identify precision, check dimensions and state the final unit.</p>"]
      ],
      formulas: [
        ["Velocity dimension","[v] = [LT⁻¹]","Displacement per unit time."],["Acceleration dimension","[a] = [LT⁻²]","Rate of change of velocity."],["Force dimension","[F] = [MLT⁻²]","From F = ma."],["Work / energy dimension","[E] = [ML²T⁻²]","Force multiplied by displacement."],["Pressure dimension","[P] = [ML⁻¹T⁻²]","Force per unit area."],["Percentage error","% error = (Δx/x) × 100","Δx is absolute error."],["Product error","Δz/z ≈ Δx/x + Δy/y","For z = xy, maximum fractional error."],["Power-law error","Δ(xⁿ)/xⁿ ≈ |n| Δx/x","For small fractional errors."],["Vernier least count","LC = 1 MSD − 1 VSD","Use the positive magnitude."],["Screw gauge least count","LC = pitch / circular divisions","Apply zero correction."],["Dimensional homogeneity","Dimensions of every term in an equation must match","Necessary test for a physical equation."],["Relative error","δx = Δx/x","For small measurement uncertainty."],["Sum error","Δz = Δx + Δy","For z = x + y."],["Difference error","Δz = Δx + Δy","For z = x − y, maximum absolute error."],["Quotient error","Δz/z ≈ Δx/x + Δy/y","For z = x/y."],["Product error","Δz/z ≈ Δx/x + Δy/y","For z = xy."],["Density dimension","[ρ] = [ML⁻³]","Mass per unit volume."],["Momentum dimension","[p] = [MLT⁻¹]","Mass times velocity."],["Gravitational constant dimension","[G] = [M⁻¹L³T⁻²]","From F = Gm₁m₂/r²."],["Frequency dimension","[f] = [T⁻¹]","Cycles per unit time."],["Force dimension","[F] = [MLT⁻²]","Newton’s second law."]
      ],
      questions: [
        {q:"The dimensional formula of impulse is:",o:["[MLT⁻¹]","[MLT⁻²]","[ML²T⁻²]","[M⁰LT⁻¹]"],a:0,e:"Impulse = force × time, so [MLT⁻²][T] = [MLT⁻¹]."},
        {q:"If the side of a cube is measured with 2% error, the maximum percentage error in its volume is:",o:["2%","4%","6%","8%"],a:2,e:"V ∝ a³, hence percentage error = 3 × 2% = 6%."},
        {q:"Which pair has the same dimensions?",o:["Work and torque","Force and pressure","Momentum and energy","Power and impulse"],a:0,e:"Both work and torque have dimensions [ML²T⁻²], though they are different physical quantities."},
        {q:"A vernier has 10 divisions equal to 9 main-scale divisions. If 1 MSD = 1 mm, its least count is:",o:["1 mm","0.9 mm","0.1 mm","0.01 mm"],a:2,e:"1 VSD = 0.9 mm; LC = 1 − 0.9 = 0.1 mm."},
        {q:"The number 0.00450 contains how many significant figures?",o:["2","3","4","5"],a:1,e:"Leading zeros are not significant; 4, 5 and the final zero are significant."}
      ]
    },
    "motion-in-a-straight-line": {
      notes: [
        ["1. Position, distance and displacement","<p>Position specifies where an object is relative to an origin. Distance is the total path length and is a scalar; displacement is the directed change in position and is a vector in one dimension.</p><p>Distance is always non-negative and is at least the magnitude of displacement. A round trip can have non-zero distance but zero displacement.</p>"],
        ["2. Speed and velocity","<p>Average speed = total distance / total time. Average velocity = displacement / time interval. Instantaneous velocity is the limiting value of average velocity over a very small interval and equals dx/dt.</p><p>The sign of one-dimensional velocity indicates direction. Speed is the magnitude of velocity.</p>"],
        ["3. Acceleration","<p>Average acceleration is change in velocity divided by elapsed time. Instantaneous acceleration is a = dv/dt = d²x/dt². Acceleration can be opposite to velocity, in which case the speed may decrease.</p><p>Do not assume negative acceleration always means slowing down; compare the signs of velocity and acceleration.</p>"],
        ["4. Equations of uniformly accelerated motion","<p>For constant acceleration, v = u + at, s = ut + ½at² and v² = u² + 2as. These equations apply only when acceleration is constant and the motion is along a straight line.</p><p>Choose a consistent positive direction and use signed values for displacement, velocity and acceleration.</p>"],
        ["5. Graphs of motion","<p>The slope of an x–t graph is velocity. The slope of a v–t graph is acceleration. The signed area under a v–t graph gives displacement; the area under a speed–time graph gives distance.</p><p>A horizontal v–t line represents constant velocity. A straight sloping v–t line represents constant acceleration.</p>"],
        ["6. Relative velocity and free fall","<p>For two objects moving along a line, relative velocity of A with respect to B is vAB = vA − vB. In free fall near Earth's surface, acceleration has magnitude g and points downward, independent of mass when air resistance is negligible.</p><p>Set the upward or downward direction as positive before applying the constant-acceleration equations.</p>"]
      ],
      formulas: [
        ["Average speed","total distance / total time","Scalar quantity."],["Average velocity","v̄ = Δx/Δt","Signed displacement per time."],["Instantaneous velocity","v = dx/dt","Slope of position–time graph."],["Acceleration","a = dv/dt = d²x/dt²","Slope of velocity–time graph."],["First equation","v = u + at","Constant acceleration."],["Second equation","s = ut + ½at²","Constant acceleration."],["Third equation","v² = u² + 2as","Constant acceleration."],["Displacement","s = (u+v)t/2","Constant acceleration."],["Relative velocity","vAB = vA − vB","One-dimensional signed velocities."],["Free fall","v = u ± gt","Choose a sign convention."],["Displacement","s = ut + ½at²","Constant acceleration."],["Velocity-position relation","v² = u² + 2as","Constant acceleration."],["Average velocity","vavg = (u + v)/2","Constant acceleration only."],["Nth-second displacement","sn = u + ½a(2n − 1)","For the nth one-second interval."],["Position function","x(t) = x₀ + ut + ½at²","Constant acceleration."],["Velocity from position","v = dx/dt","Instantaneous velocity."],["Acceleration from velocity","a = dv/dt","Instantaneous acceleration."],["Relative velocity","vAB = vA − vB","Signed one-dimensional velocities."],["Distance for uniform speed","s = vt","Constant speed."],["Stopping time","t = −u/a","For constant retardation, a opposite to u."],["Stopping distance","s = −u²/(2a)","For constant retardation."]
      ],
      questions: [
        {q:"A car covers 100 m in 5 s at constant speed. Its speed is:",o:["5 m/s","10 m/s","20 m/s","25 m/s"],a:2,e:"Speed = 100/5 = 20 m/s."},
        {q:"A body starts from rest and accelerates at 2 m/s² for 5 s. Its final speed is:",o:["5 m/s","10 m/s","15 m/s","20 m/s"],a:1,e:"v = u + at = 0 + 2×5 = 10 m/s."},
        {q:"The area under a velocity–time graph represents:",o:["Acceleration","Displacement","Jerk","Speed"],a:1,e:"Integrating velocity over time gives displacement."},
        {q:"A ball is thrown vertically upward. At its highest point:",o:["Velocity and acceleration are zero","Velocity is zero, acceleration is downward","Acceleration is zero","Velocity is maximum"],a:1,e:"Instantaneous velocity is zero, but gravitational acceleration remains downward."},
        {q:"Two cars move in the same direction at 25 m/s and 15 m/s. The relative speed is:",o:["10 m/s","15 m/s","25 m/s","40 m/s"],a:0,e:"Relative velocity = 25 − 15 = 10 m/s."}
      ]
    },
    "motion-in-a-plane": {
      notes: [
        ["1. Scalars and vectors","<p>A scalar is specified by magnitude; a vector requires magnitude and direction. Vectors obey the triangle and parallelogram laws of addition. Multiplying a vector by a scalar changes its magnitude and may reverse its direction.</p><p>Position, displacement, velocity, acceleration and force are vectors. Mass, time, energy and temperature are scalars.</p>"],
        ["2. Components and unit vectors","<p>A vector A in a plane can be resolved as Ax = A cosθ and Ay = A sinθ when θ is measured from the positive x-axis. In unit-vector form A = Ax î + Ay ĵ.</p><p>The magnitude is √(Ax² + Ay²), and direction is obtained from tanθ = Ay/Ax with the correct quadrant.</p>"],
        ["3. Projectile motion","<p>Projectile motion near Earth's surface is two-dimensional motion with constant downward acceleration g and negligible air resistance. Horizontal velocity remains constant while vertical velocity changes uniformly.</p><p>The trajectory is parabolic. Resolve initial velocity into u cosθ horizontally and u sinθ vertically.</p>"],
        ["4. Uniform circular motion","<p>In uniform circular motion, speed is constant but velocity changes direction. The acceleration is centripetal, directed toward the centre, with magnitude v²/r = ω²r.</p><p>Angular speed ω = 2π/T = 2πf. Linear speed is v = ωr.</p>"],
        ["5. Relative motion in two dimensions","<p>Relative velocity is vector subtraction: vAB = vA − vB. For river-boat and rain-man problems, resolve velocities into perpendicular components and use vector addition to determine resultant motion.</p><p>Draw a vector diagram before using trigonometry.</p>"],
        ["6. Problem-solving method","<p>Choose perpendicular axes, resolve all vectors, and write independent equations along x and y. In projectile motion, horizontal and vertical motions share the same time interval.</p><p>Check that the final vector direction and units are physically sensible.</p>"]
      ],
      formulas: [
        ["Vector magnitude","A = √(Ax² + Ay²)","Two perpendicular components."],["Components","Ax = A cosθ; Ay = A sinθ","θ from positive x-axis."],["Projectile time of flight","T = 2u sinθ/g","Same launch and landing level."],["Projectile maximum height","H = u² sin²θ/(2g)","Neglect air resistance."],["Projectile range","R = u² sin2θ/g","Same launch and landing level."],["Trajectory","y = x tanθ − gx²/(2u²cos²θ)","Parabolic path."],["Circular speed","v = ωr","ω in rad/s."],["Centripetal acceleration","ac = v²/r = ω²r","Towards centre."],["Angular speed","ω = 2π/T = 2πf","Uniform circular motion."],["Relative velocity","vAB = vA − vB","Vector subtraction."],["Vector dot product","A⃗·B⃗ = AB cosθ","Scalar product."],["Vector cross product","|A⃗×B⃗| = AB sinθ","Magnitude of vector product."],["Projectile horizontal range","R = u²sin2θ/g","Same launch and landing level."],["Projectile horizontal position","x = u cosθ · t","Neglect air resistance."],["Projectile vertical position","y = u sinθ · t − ½gt²","Upward positive."],["Projectile maximum height","H = u²sin²θ/(2g)","At vertical velocity zero."],["Projectile time to maximum height","tH = u sinθ/g","Same launch level."],["Uniform circular acceleration","ac = ω²r = v²/r","Directed towards centre."],["Centripetal force","F = mv²/r","Net inward force."],["Angular displacement","θ = ωt","Constant angular speed."],["Relative acceleration","aAB = aA − aB","Vector subtraction."]
      ],
      questions: [
        {q:"A vector has components 3 and 4. Its magnitude is:",o:["3","4","5","7"],a:2,e:"Magnitude = √(3²+4²) = 5."},
        {q:"A projectile is launched at 20 m/s at 30° to the horizontal. Taking g = 10 m/s², its time of flight is:",o:["1 s","2 s","3 s","4 s"],a:1,e:"T = 2u sinθ/g = 40×0.5/10 = 2 s."},
        {q:"At the highest point of projectile motion, the acceleration is:",o:["Zero","g upward","g downward","Horizontal"],a:2,e:"Gravity acts downward throughout the flight."},
        {q:"A body moves in a circle of radius 2 m at 4 m/s. Centripetal acceleration is:",o:["2 m/s²","4 m/s²","8 m/s²","16 m/s²"],a:2,e:"ac = v²/r = 16/2 = 8 m/s²."},
        {q:"For a fixed launch speed and same launch/landing height, maximum projectile range occurs at:",o:["30°","45°","60°","90°"],a:1,e:"R is maximum when sin2θ = 1, so θ = 45°."}
      ]
    },
    "laws-of-motion": {
      notes: [
        ["1. Newton's first law and inertia","<p>An object remains at rest or in uniform straight-line motion unless acted on by a non-zero resultant external force. Inertia is resistance to a change in motion and is measured by mass.</p><p>Equilibrium means the vector sum of external forces is zero; it does not require the object to be at rest.</p>"],
        ["2. Newton's second law","<p>The net external force equals the rate of change of momentum: F = dp/dt. For constant mass, F = ma. Force and acceleration point in the same direction for positive mass.</p><p>Impulse equals change in momentum and is useful for short-duration collisions.</p>"],
        ["3. Newton's third law","<p>For every action there is an equal and opposite reaction. The two forces act on different bodies, so they do not cancel on a single-body free-body diagram.</p><p>Contact forces, tension and normal reactions occur in action–reaction pairs between interacting bodies.</p>"],
        ["4. Free-body diagrams and friction","<p>A free-body diagram isolates one object and shows every external force acting on it. Static friction adjusts up to a maximum value μsN; kinetic friction has magnitude μkN in the simple dry-friction model.</p><p>Friction opposes relative slipping or its tendency, not necessarily the direction of motion of the object's centre of mass.</p>"],
        ["5. Inclined planes and connected bodies","<p>Resolve weight mg into mg sinθ down the plane and mg cosθ perpendicular to it. For ideal strings and pulleys, tension is uniform in a massless string passing over a frictionless pulley.</p><p>Write one Newton's second-law equation for each body using a consistent sign convention.</p>"],
        ["6. Circular motion and pseudo force","<p>For circular motion, the net inward force is mv²/r. Centripetal force is not a new interaction; it is the name for the resultant inward force supplied by tension, friction, gravity or contact forces.</p><p>In a non-inertial frame accelerating at a, introduce pseudo force −ma for equilibrium-style analysis.</p>"]
      ],
      formulas: [
        ["Newton's second law","Fnet = dp/dt","For constant mass, F = ma."],["Momentum","p = mv","Vector quantity."],["Impulse","J = Favg Δt = Δp","For constant average force."],["Static friction","fs ≤ μsN","Self-adjusting up to limiting value."],["Kinetic friction","fk = μkN","Simple dry-friction model."],["Limiting friction","fs,max = μsN","At impending slip."],["Inclined-plane components","mg sinθ; mg cosθ","Parallel and perpendicular to plane."],["Centripetal force requirement","F inward = mv²/r","Net radial force."],["Centripetal acceleration","ac = v²/r","Towards centre."],["Pseudo force","Fpseudo = −maframe","In a translating non-inertial frame."],["Newton’s second law","Fnet = ma","Constant mass."],["Impulse","J = ∫Fdt = Δp","Area under force-time graph."],["Momentum","p = mv","Linear momentum."],["Limiting friction","fmax = μsN","At impending motion."],["Kinetic friction","fk = μkN","Sliding contact model."],["Friction angle","tanλ = μs","Angle of friction."],["Angle of repose","tanθr = μs","At impending sliding on incline."],["Inclined plane normal","N = mg cosθ","No other perpendicular force."],["Inclined plane component","mg sinθ","Down the plane."],["Lift apparent weight","N = m(g + a)","Lift accelerating upward."],["Lift apparent weight","N = m(g − a)","Lift accelerating downward."]
      ],
      questions: [
        {q:"A 2 kg body experiences a net force of 10 N. Its acceleration is:",o:["2 m/s²","5 m/s²","10 m/s²","20 m/s²"],a:1,e:"a = F/m = 10/2 = 5 m/s²."},
        {q:"The action and reaction forces:",o:["Act on the same body","Act on different bodies","Are unequal","Always cancel each other"],a:1,e:"They act on different interacting bodies."},
        {q:"A 5 kg block rests on a horizontal surface. If μs = 0.4 and g = 10 m/s², maximum static friction is:",o:["10 N","20 N","40 N","50 N"],a:1,e:"N = mg = 50 N; fs,max = 0.4×50 = 20 N."},
        {q:"A 1 kg body moves at 4 m/s in a circle of radius 2 m. Required inward force is:",o:["2 N","4 N","8 N","16 N"],a:2,e:"F = mv²/r = 1×16/2 = 8 N."},
        {q:"A 3 kg body has its velocity changed by 2 m/s. Magnitude of impulse is:",o:["1.5 Ns","5 Ns","6 Ns","9 Ns"],a:2,e:"Impulse magnitude = change in momentum = mΔv = 3×2 = 6 Ns."}
      ]
    },
    "work-energy-and-power": {
      notes: [
        ["1. Work done by a constant force","<p>Work is the scalar product of force and displacement: W = F·s = Fs cosθ. Work is positive when force has a component along displacement, negative when opposite, and zero when perpendicular.</p><p>Work is a scalar and its SI unit is joule.</p>"],
        ["2. Variable force and work graphs","<p>For a variable force, work is the integral of the force component along the path: W = ∫F·dr. In one dimension, signed area under an F–x graph gives work.</p><p>For a spring, force changes linearly with displacement, producing a triangular area in the force–extension graph.</p>"],
        ["3. Work–energy theorem","<p>The net work done by all forces equals the change in kinetic energy: Wnet = ΔK. This theorem is often simpler than solving acceleration as a function of time.</p><p>Use net work, not the work of one force alone, when applying the theorem to kinetic-energy change.</p>"],
        ["4. Potential energy and conservative forces","<p>A conservative force has work independent of path and can be associated with potential energy. Work by a conservative force is minus the change in potential energy.</p><p>Gravity near Earth's surface has U = mgh; an ideal spring has U = ½kx² measured from its natural length.</p>"],
        ["5. Conservation of mechanical energy","<p>If only conservative forces do work, K + U remains constant. If non-conservative forces such as friction act, their work equals the change in mechanical energy.</p><p>Choose a convenient zero level for potential energy and keep it consistent.</p>"],
        ["6. Power and collisions","<p>Average power is work per time; instantaneous power is P = F·v. In an isolated collision, total momentum is conserved. Kinetic energy is conserved only in an elastic collision.</p><p>Coefficient of restitution relates relative speed of separation to relative speed of approach along the line of impact.</p>"]
      ],
      formulas: [
        ["Constant-force work","W = Fs cosθ","θ between force and displacement."],["Variable-force work","W = ∫F·dr","Area under F–x curve in 1D."],["Kinetic energy","K = ½mv²","Translational kinetic energy."],["Work–energy theorem","Wnet = ΔK","Net work changes kinetic energy."],["Gravitational potential energy","U = mgh","Near Earth's surface."],["Spring potential energy","U = ½kx²","Ideal spring."],["Mechanical energy","E = K + U","Conserved for conservative forces only."],["Power","Pavg = W/Δt","Average power."],["Instantaneous power","P = F·v","Dot product."],["Coefficient of restitution","e = relative separation speed / approach speed","Along line of impact."],["Gravitational work","W = −ΔU","For a conservative gravitational force."],["Spring force","F = −kx","Hooke’s law."],["Spring work","W = ½k(x₁² − x₂²)","Work done by spring."],["Power","P = dW/dt = F⃗·v⃗","Instantaneous power."],["Potential energy change","ΔU = −Wconservative","Conservative force."],["Escape speed","ve = √(2GM/R)","Neglect atmosphere and rotation."],["Elastic collision momentum","m₁u₁ + m₂u₂ = m₁v₁ + m₂v₂","One-dimensional isolated collision."],["Elastic collision energy","½m₁u₁² + ½m₂u₂² = ½m₁v₁² + ½m₂v₂²","Kinetic energy conserved."],["Restitution","e = (v₂ − v₁)/(u₁ − u₂)","One-dimensional sign convention."],["Work by variable force","W = ∫F(x)dx","One-dimensional motion."],["Power from speed","P = Fv cosθ","θ between force and velocity."]
      ],
      questions: [
        {q:"A 10 N force acts through 3 m in its direction. Work done is:",o:["3 J","10 J","13 J","30 J"],a:3,e:"W = Fs = 10×3 = 30 J."},
        {q:"A 2 kg body moving at 3 m/s has kinetic energy:",o:["3 J","6 J","9 J","18 J"],a:2,e:"K = ½×2×9 = 9 J."},
        {q:"The work done by centripetal force in uniform circular motion is:",o:["Positive","Negative","Zero","Infinite"],a:2,e:"Centripetal force is perpendicular to instantaneous displacement."},
        {q:"A spring of k = 200 N/m is stretched by 0.1 m. Stored energy is:",o:["0.1 J","1 J","2 J","10 J"],a:1,e:"U = ½kx² = 100×0.01 = 1 J."},
        {q:"A machine does 600 J work in 3 s. Its average power is:",o:["100 W","200 W","300 W","1800 W"],a:1,e:"P = W/t = 600/3 = 200 W."}
      ]
    },
    "system-of-particles-and-rotational-motion": {
      notes: [
        ["1. Centre of mass","<p>The centre of mass is the weighted average position of a system: rCM = Σmiri/Σmi. For a rigid body, it is fixed relative to the body, though it need not lie inside the material.</p><p>The motion of the centre of mass depends only on the net external force: M aCM = Fexternal.</p>"],
        ["2. Linear momentum and collisions","<p>Total momentum of a system is conserved when net external force or external impulse is zero. Internal forces occur in equal-and-opposite pairs and do not change total system momentum.</p><p>In an elastic collision, both momentum and kinetic energy are conserved; in an inelastic collision, momentum is conserved but kinetic energy is not.</p>"],
        ["3. Torque and angular momentum","<p>Torque is τ = r×F and measures the turning effect of force about a chosen origin. Angular momentum of a particle is L = r×p. For a rigid body rotating about a fixed principal axis, L = Iω.</p><p>Net external torque equals the rate of change of angular momentum.</p>"],
        ["4. Moment of inertia","<p>Moment of inertia I = Σmiri² for discrete particles and I = ∫r²dm for a continuous body. It depends on mass distribution and the chosen axis, not just total mass.</p><p>Radius of gyration K is defined by I = MK².</p>"],
        ["5. Rotational kinematics and dynamics","<p>For constant angular acceleration, ω = ω₀ + αt, θ = ω₀t + ½αt² and ω² = ω₀² + 2αθ. Rotational dynamics about a fixed axis is τ = Iα.</p><p>Angular quantities are measured in radians, rad/s and rad/s².</p>"],
        ["6. Rolling motion and energy","<p>For pure rolling without slipping, vCM = Rω and aCM = Rα. Total kinetic energy is translational plus rotational: ½MvCM² + ½Iω².</p><p>Static friction may provide the torque needed for rolling, but the point of contact is instantaneously at rest relative to the ground in ideal pure rolling.</p>"]
      ],
      formulas: [
        ["Centre of mass","rCM = Σmiri / Σmi","Vector weighted average."],["Centre-of-mass dynamics","M aCM = Fexternal","M is total mass."],["Linear momentum","p = mv","Conserved for isolated systems."],["Torque","τ = r × F","Magnitude rF sinθ."],["Angular momentum","L = r × p","For a particle."],["Rotational dynamics","τnet = Iα","Fixed-axis rotation."],["Moment of inertia","I = Σmiri² = ∫r²dm","About specified axis."],["Parallel-axis theorem","I = ICM + Md²","Axes parallel, separation d."],["Perpendicular-axis theorem","Iz = Ix + Iy","For a plane lamina."],["Rolling condition","vCM = Rω","Pure rolling without slipping."],["Angular velocity","ω = dθ/dt","Rate of angular displacement."],["Angular acceleration","α = dω/dt","Rate of angular velocity."],["Rotational kinematics","ω = ω₀ + αt","Constant angular acceleration."],["Angular displacement","θ = ω₀t + ½αt²","Constant angular acceleration."],["Rotational dynamics","τ = Iα","Fixed axis, constant I."],["Rotational kinetic energy","Krot = ½Iω²","Rigid body rotation."],["Angular momentum","L = Iω","Fixed principal axis."],["Rotational work","W = τθ","Constant torque."],["Rotational power","P = τω","Torque and angular velocity along axis."],["Rolling kinetic energy","K = ½Mv² + ½Icmω²","Translation plus rotation."],["Radius of gyration","I = Mk²","k is radius of gyration."]
      ],
      questions: [
        {q:"Two masses 2 kg and 3 kg are at x = 0 m and x = 5 m. Centre of mass is at:",o:["2 m","3 m","4 m","5 m"],a:1,e:"xCM = (2×0 + 3×5)/(2+3) = 3 m."},
        {q:"The SI unit of torque is:",o:["N","N m","J/s","kg m/s"],a:1,e:"Torque has unit newton metre."},
        {q:"If the moment of inertia is doubled at constant angular momentum, angular speed becomes:",o:["Double","Half","Four times","Unchanged"],a:1,e:"L = Iω is conserved, so ω halves."},
        {q:"A wheel rolls without slipping with radius 0.5 m and angular speed 4 rad/s. Its centre speed is:",o:["0.5 m/s","1 m/s","2 m/s","4 m/s"],a:2,e:"v = Rω = 0.5×4 = 2 m/s."},
        {q:"A constant torque of 6 N m acts on I = 2 kg m². Angular acceleration is:",o:["2 rad/s²","3 rad/s²","6 rad/s²","12 rad/s²"],a:1,e:"α = τ/I = 6/2 = 3 rad/s²."}
      ]
    },
    "gravitation": {
      notes: [
        ["1. Newton's law of gravitation","<p>Every pair of point masses attracts with force proportional to the product of their masses and inversely proportional to the square of separation. The force acts along the line joining the masses.</p><p>Gravitational force is always attractive. For spherical bodies outside them, the field is equivalent to that of a point mass at the centre.</p>"],
        ["2. Gravitational field and potential","<p>Gravitational field is force per unit test mass: g = F/m. For a point mass M, its magnitude is GM/r² and direction is radially inward.</p><p>Gravitational potential is potential energy per unit mass. Taking zero at infinity, V = −GM/r. Potential is scalar; field is vector.</p>"],
        ["3. Variation of g","<p>At height h above Earth's surface, g decreases as GM/(R+h)². At depth d inside a uniform-density Earth, g approximately decreases linearly as g(1−d/R).</p><p>These expressions use idealised spherical Earth models; the depth result assumes uniform density.</p>"],
        ["4. Escape speed and orbital speed","<p>Escape speed is the minimum launch speed needed to reach infinity with zero residual speed, neglecting atmosphere and rotation. Circular orbital speed follows from equating gravity to centripetal force.</p><p>For a circular orbit, orbital speed is independent of satellite mass.</p>"],
        ["5. Satellites and orbital energy","<p>A satellite in a circular orbit has kinetic energy GMm/(2r), potential energy −GMm/r and total energy −GMm/(2r). A lower circular orbit has greater speed and more negative total energy.</p><p>Geostationary satellites orbit in Earth's equatorial plane, in the direction of rotation, with a period equal to one sidereal day.</p>"],
        ["6. Kepler's laws","<p>Kepler's first law states that planets move in ellipses with the Sun at one focus. The line joining planet and Sun sweeps equal areas in equal times, expressing conservation of angular momentum.</p><p>The square of orbital period is proportional to the cube of the semi-major axis for bodies orbiting the same central mass.</p>"]
      ],
      formulas: [
        ["Gravitational force","F = Gm₁m₂/r²","Attractive; along line joining masses."],["Field strength","g = GM/r²","Radially inward."],["Potential","V = −GM/r","Zero at infinity."],["Potential energy","U = −GMm/r","Two-body gravitational energy."],["Acceleration at height","gh = g(R/(R+h))²","Spherical Earth approximation."],["Acceleration at depth","gd ≈ g(1−d/R)","Uniform-density Earth model."],["Escape speed","ve = √(2GM/R) = √(2gR)","From Earth's surface."],["Circular orbital speed","vo = √(GM/r)","Circular orbit."],["Orbital period","T = 2π√(r³/GM)","Circular orbit."],["Satellite total energy","E = −GMm/(2r)","Circular orbit."],["Gravitational field inside shell","g = 0","Uniform spherical shell interior."],["Potential inside shell","V = −GM/R","Constant inside a thin spherical shell."],["Escape speed at radius r","ve = √(2GM/r)","From distance r from centre."],["Kepler third law","T² = 4π²r³/(GM)","Circular orbit; semimajor axis for ellipse."],["Orbital kinetic energy","K = GMm/(2r)","Circular orbit."],["Orbital potential energy","U = −GMm/r","Circular orbit."],["Binding energy of satellite","Eb = GMm/(2r)","Magnitude of total orbital energy."],["Geostationary radius","r = [GMT²/(4π²)]^(1/3)","T equals Earth’s rotation period."],["Gravitational potential energy change","ΔU = GMm(1/r₁ − 1/r₂)","Reference zero at infinity."],["g at height h","gh = g₀[R/(R+h)]²","Spherical Earth."],["g at depth d","gd = g₀(1 − d/R)","Uniform-density Earth approximation."]
      ],
      questions: [
        {q:"If the distance between two point masses is doubled, gravitational force becomes:",o:["Double","Half","One-fourth","Four times"],a:2,e:"F ∝ 1/r², so it becomes one-fourth."},
        {q:"Gravitational potential due to a point mass at distance r is:",o:["GM/r","−GM/r","GM/r²","−GM/r²"],a:1,e:"With zero potential at infinity, V = −GM/r."},
        {q:"The orbital speed of a satellite in a circular orbit depends on:",o:["Satellite mass only","Central mass and orbital radius","Satellite charge","Satellite shape"],a:1,e:"vo = √(GM/r)."},
        {q:"If orbital radius becomes 4 times, orbital period becomes:",o:["2 times","4 times","8 times","16 times"],a:2,e:"T ∝ r^(3/2), so 4^(3/2) = 8."},
        {q:"For a circular satellite orbit, total mechanical energy is:",o:["Positive","Zero","−GMm/(2r)","−GMm/r"],a:2,e:"K = GMm/(2r), U = −GMm/r, hence E = −GMm/(2r)."}
      ]
    },
    "mechanical-properties-of-solids": {
      notes: [
        ["1. Elasticity and deformation","<p>Elasticity is the ability of a material to regain its original shape and size after the deforming force is removed, within its elastic limit. Stress is restoring force per unit area; strain is a dimensionless measure of deformation.</p><p>Beyond the elastic limit, permanent deformation may occur. Real materials may show elastic, plastic and fracture regions.</p>"],
        ["2. Stress and strain","<p>Longitudinal stress is F/A and longitudinal strain is ΔL/L. Volume strain is ΔV/V. Shear strain is approximately the angular deformation in radians for small angles.</p><p>Stress has SI unit pascal; strain has no unit.</p>"],
        ["3. Hooke's law and Young's modulus","<p>Within the proportional limit, stress is proportional to strain. Young's modulus Y = longitudinal stress / longitudinal strain = FL/(AΔL).</p><p>A larger Young's modulus means a stiffer material: for the same dimensions and force, extension is smaller.</p>"],
        ["4. Bulk and shear modulus","<p>Bulk modulus B = −ΔP/(ΔV/V), where the negative sign indicates volume decreases when pressure increases. Shear modulus G is shear stress divided by shear strain.</p><p>Compressibility is the reciprocal of bulk modulus.</p>"],
        ["5. Poisson's ratio and elastic energy","<p>Poisson's ratio is the magnitude of lateral strain divided by longitudinal strain. When a wire is stretched, it generally becomes thinner.</p><p>For a linearly elastic wire, energy stored is ½FΔL. Energy density is ½ × stress × strain.</p>"],
        ["6. Stress–strain curve and applications","<p>The stress–strain curve identifies proportional limit, elastic limit, yield region, ultimate tensile stress and fracture. Ductile materials show substantial plastic deformation before breaking; brittle materials fracture with little plastic deformation.</p><p>For wires in series, the same force acts through each wire and extensions add. For parallel wires, extensions are equal and forces add.</p>"]
      ],
      formulas: [
        ["Longitudinal stress","σ = F/A","Normal force per cross-sectional area."],["Longitudinal strain","ε = ΔL/L","Dimensionless."],["Young's modulus","Y = (F/A)/(ΔL/L)","Within linear elastic region."],["Extension of a wire","ΔL = FL/(AY)","Uniform wire."],["Bulk modulus","B = −ΔP/(ΔV/V)","Positive for compression."],["Compressibility","κ = 1/B","Reciprocal of bulk modulus."],["Shear modulus","G = shear stress / shear strain","Small shear deformation."],["Poisson ratio","ν = − lateral strain / longitudinal strain","Sign convention; magnitude often quoted."],["Elastic energy","U = ½FΔL","Linear elastic wire."],["Elastic energy density","u = ½σε","Energy per unit volume."],["Bulk modulus","B = −V(dP/dV)","Resistance to volume change."],["Shear modulus","G = shear stress/shear strain","Small deformation."],["Young modulus","Y = longitudinal stress/longitudinal strain","Within elastic limit."],["Lateral strain","εlat = Δd/d","Transverse fractional change."],["Longitudinal strain","εlong = ΔL/L","Axial fractional change."],["Poisson ratio","ν = −εlat/εlong","For isotropic material."],["Modulus relation","Y = 2G(1 + ν)","Isotropic homogeneous solid."],["Modulus relation","Y = 3B(1 − 2ν)","Isotropic homogeneous solid."],["Elastic energy per volume","u = ½Yε²","Uniaxial linear elasticity."],["Extension due to own weight","ΔL = ρgL²/(2Y)","Uniform vertical wire."],["Breaking stress","σbreak = Fbreak/A","Failure stress."]
      ],
      questions: [
        {q:"A wire of length 2 m extends by 1 mm. Its longitudinal strain is:",o:["5×10⁻⁴","5×10⁻³","2×10⁻³","2×10⁻⁴"],a:0,e:"Strain = 0.001/2 = 5×10⁻⁴."},
        {q:"The SI unit of Young's modulus is:",o:["N","N m","Pa","No unit"],a:2,e:"Young's modulus has the same unit as stress: pascal."},
        {q:"For a wire, extension is inversely proportional to:",o:["Applied force","Length","Cross-sectional area","Time"],a:2,e:"ΔL = FL/(AY), so extension is inversely proportional to A."},
        {q:"Bulk modulus is defined using:",o:["Shear stress","Volume strain","Longitudinal strain only","Mass density only"],a:1,e:"B = −pressure change / fractional volume change."},
        {q:"The energy stored in a linearly elastic wire stretched by force F through extension x is:",o:["Fx","½Fx","2Fx","F/x"],a:1,e:"The force rises linearly from zero to F, so work is triangular area ½Fx."}
      ]
    }
  };

  const $ = s => document.querySelector(s);
  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const route = () => {
    const p = new URLSearchParams(location.search);
    const chapterName = p.get("chapterName") || p.get("catalogChapter") || "";
    const slug = p.get("catalogChapter") || chapterName.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
    const subject = p.get("subjectName") || p.get("subject") || "";
    const state = window.EDUVORA_LEARNING?.getState?.();
    const dbName = state?.chapter?.chapter_name || state?.chapter?.name || "";
    return {p,slug:slug.toLowerCase(),name:dbName || chapterName || slug.replace(/-/g," "),subject};
  };
  function hasResources(type) {
    return (window.EDUVORA_LEARNING?.getResources?.(type) || []).length > 0;
  }
  function card(title,body,cls="learning-note") {
    return '<article class="'+cls+'"><h3>'+escapeHTML(title)+'</h3>'+body+'</article>';
  }
  function render() {
    const {p,slug,name,subject}=route();
    if(!name) return;
    const key=Object.keys(packs).find(k=>slug===k || slug.includes(k) || name.toLowerCase().includes(k.replace(/-/g," ")));
    const pack=(/physics/i.test(subject) || !subject) && key ? packs[key] : null;
    const state=window.EDUVORA_LEARNING?.getState?.();
    if(state?.chapter && pack && !String(state.chapter.name || state.chapter.chapter_name || "").toLowerCase().includes(key.replace(/-/g," "))) return;
    if(pack) {
      if(!hasResources("notes")) {
        const target=$("[data-learning-notes]");
        if(target) target.innerHTML='<div class="learning-content-source">EDUVORA local chapter pack · '+escapeHTML(name)+' · Study notes</div>'+pack.notes.map(n=>card(n[0],n[1])).join("");
      }
      {
        const target=$("[data-learning-formulas]");
        if(target){
          const existing=target.textContent||"";
          const missing=pack.formulas.filter(f=>!existing.includes(f[1]));
          if(missing.length){
            if(!existing.trim())target.innerHTML='<div class="learning-content-source">EDUVORA local chapter pack · '+escapeHTML(name)+' · Formula sheet</div>';
            target.insertAdjacentHTML("beforeend",missing.map(f=>card(f[0],'<div class="formula-card__expression"><code>'+escapeHTML(f[1])+'</code></div><p>'+escapeHTML(f[2])+'</p>',"formula-card")).join(""));
          }
        }
      }
      if(!hasResources("practice")) {
        const target=$("[data-learning-practice]");
        if(target) target.innerHTML='<div class="learning-content-source">Original practice questions · Not authentic PYQs</div>'+pack.questions.map((q,i)=>'<article class="question-card"><h3>Q'+(i+1)+'. '+escapeHTML(q.q)+'</h3><ol type="A">'+q.o.map(o=>'<li>'+escapeHTML(o)+'</li>').join("")+'</ol><details><summary>Show answer and explanation</summary><p><b>Answer: '+escapeHTML(q.o[q.a])+'</b></p><p>'+escapeHTML(q.e)+'</p></details></article>').join("");
      }
    }
  }
  document.addEventListener("eduvora:chapter:loaded",render);
  document.addEventListener("eduvora:chapter:contentpending",render);
  document.addEventListener("DOMContentLoaded",()=>setTimeout(render,0),{once:true});
  window.addEventListener("load",()=>setTimeout(render,0),{once:true});
  const titleNode=document.querySelector("[data-learning-chapter-title]");
  if(titleNode)new MutationObserver(()=>render()).observe(titleNode,{childList:true,subtree:true,characterData:true});
  window.EDUVORA_LOCAL_CHAPTER_PACKS = packs;

  // Remove externally generated YouTube search links/cards across every chapter page.
  function removeExternalVideoSearchLinks(root = document) {
    const anchors = root.querySelectorAll?.('a[href*="youtube.com"], a[href*="youtu.be"]') || [];
    anchors.forEach((anchor) => {
      const card = anchor.closest('[data-video-search], .video-search-card, .resource-card, .video-resource-card');
      if (card) {
        card.remove();
        return;
      }
      const heading = anchor.closest('article, li, section, .card');
      if (heading && /video\\s*search|complete chapter lecture|concept visual explanations|solved numerical questions/i.test(heading.textContent || '')) {
        heading.remove();
      } else {
        anchor.remove();
      }
    });

    root.querySelectorAll?.('[data-video-search], .video-search-card, .video-search-section').forEach((node) => {
      if (/youtube|video\\s*search|find video lessons/i.test(node.textContent || '') || node.querySelector('a[href*="youtube.com"], a[href*="youtu.be"]')) node.remove();
    });
  }

  removeExternalVideoSearchLinks();
  document.addEventListener('eduvora:chapter:loaded', () => removeExternalVideoSearchLinks());
  document.addEventListener('eduvora:chapter:contentpending', () => removeExternalVideoSearchLinks());
  const videoLinkObserver = new MutationObserver((records) => {
    records.forEach((record) => record.addedNodes.forEach((node) => {
      if (node.nodeType === 1) removeExternalVideoSearchLinks(node);
    }));
  });
  if (document.documentElement) videoLinkObserver.observe(document.documentElement, { childList: true, subtree: true });

})();
