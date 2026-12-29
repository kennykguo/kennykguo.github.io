---
layout: post
title: "adventures in a photonic wonderland"
date: 2026-12-29
description: Learning photonics from zero, starting with what a waveguide is
scripts:
  - viz.js
modules:
  - em-wave-3d.js
---

## Why photonics?

I've always enjoyed physics more than most subjects. Physics felt grounded to me since it was describing something real. Learning physics felt like learning about the rules that govern how the world actually works. What I especially liked was that I could usually build an intuition for something, no matter how complicated it seemed, by relating it to things I'd observed in everyday life. Photonics has brought back a lot of that curiosity, and I wanted to learn about inference problems from the hardware side. 

I started writing this to figure out how I could simulate an optical transmitter from first principles. This would get too lengthy if I covered every fundamental of EE in between, so I'm keeping this blog limited to documenting chain of thought sequences of concepts for building mental models, and my coolest findings/unlocks. But don't worry, I'm starting from basically zero in terms of optics knowledge! My style of explanation will be focused on building intuition, building mental models, and relating to everyday life.

## Section 1 - zero to the waveguide

The first goal is one object used in photonics, the **waveguide**, a strip of material that traps light and steers it around a chip, the same way a copper trace carries current around a circuit.

To get there, this part covers some prerequisites.

### What is light?

Light from a lamp travels across the room. When you look at the lamp, it looks bright. Energy must have travelled from the lamp, through space, eventually into your eyes. Your eyes must be receiving something from the lamp.

But what exactly is travelling? Light is a propagating **disturbance** of energy in space. But it doesn't need a medium. Something like sound travels using air as a medium. So how does this work?

A disturbance needs something to disturb. For something like sound, it would be the air. For light, it's the **electric and magnetic fields**.

### From a charge to a disturbance to a wave

Imagine a charge, creating an unchanging electric field around it. If I physically move the charge back and forth, what happens? What I do know is that a positive charge produces an electric field throughout space:

$$
\vec{E} = \frac{q}{4\pi\varepsilon_0 r^2}\,\hat{r}
$$

But this is not enough to describe how an electric field changes when I move a charge. We need Maxwell's equations, another set of fundamental laws, which describe how EM fields change with time. Without doing any theory at all, I might intuitively assume that the electric field farther away would take some time to change, longer than the field closer. Now, moving the charge back and forth creates a "disturbance" in the electric field. Not necessarily a wave of any kind yet.

A changing magnetic field creates an electric field that curls around it, which is **Faraday's law**. A changing electric field creates a magnetic field that curls around it, which is the **Maxwell-Ampère law**.

So a changing $$\vec{E}$$ creates a $$\vec{B}$$, the changing $$\vec{B}$$ creates an $$\vec{E}$$, and so on. Each one keeps regenerating the other, and the pair moves forward together. No material has to be there, e.g. no air.

### Maxwell's equations

A bit of theory. In empty space, with no charges or currents around, those rules are:

$$
\begin{aligned}
\nabla \cdot \vec{E} &= 0 \\
\nabla \times \vec{E} &= -\frac{\partial \vec{B}}{\partial t} \\
\nabla \cdot \vec{B} &= 0 \\
\nabla \times \vec{B} &= \mu_0 \varepsilon_0 \frac{\partial \vec{E}}{\partial t}
\end{aligned}
$$

Intuitively:

- $$\nabla \cdot \vec{E} = 0$$ means with no charges around, electric field lines don't start or end anywhere.
- $$\nabla \cdot \vec{B} = 0$$ means magnetic field lines never start or end, anywhere. There are no magnetic charges.
- $$\nabla \times \vec{E} = -\partial \vec{B} / \partial t$$ means a changing $$\vec{B}$$ makes an $$\vec{E}$$ that curls around it.
- $$\nabla \times \vec{B} = \mu_0 \varepsilon_0 \, \partial \vec{E} / \partial t$$ means a changing $$\vec{E}$$ makes a $$\vec{B}$$ that curls around it.

### The wave equation

From these equations, I can get something interesting:

$$
\nabla^2 \vec{E} = \mu_0 \varepsilon_0 \frac{\partial^2 \vec{E}}{\partial t^2}
$$

This is the **wave equation**. It ties the field's curvature in space to how the field accelerates in time. Back to what I meant by "not necessarily a wave of any kind yet". Any shape of disturbance satisfies this equation, as long as it moves at the speed $$c = 1/\sqrt{\mu_0 \varepsilon_0} \approx 3 \times 10^8 \text{ m/s}$$. So I don't have to move the charge back and forth periodically. A single sharp jerk sends out a single sharp pulse, while moving the charge back and forth in a sinusoidal fashion sends out a sinusoidal wave, oscillating in space and in time. Both travel outward at $$c$$. The sinusoid is the special one, because any other shape can be built by adding sinusoids together.

What if I move the charge very slowly, or very fast? The equation still holds either way, and the disturbance always travels at $$c$$. What changes is the frequency. Wiggle the charge slowly and the wave has a long wavelength, like the radio waves from an antenna. Wiggle it about $$5 \times 10^{14}$$ times a second and the wave is visible light. So "no light" only means no light our eyes can see. Slow wiggles also carry very little energy, since the strength of the disturbance depends on how hard the charge accelerates. And a charge moving at a steady speed sends out nothing at all. Its field just slides along with it, so only speeding up or slowing down makes a disturbance.

<figure class="viz" data-viz="charge-disturbance" data-label="A charge moved once, or wiggled, and the disturbance it sends out">
  <div class="viz-stage"></div>
  <figcaption>One sharp jerk sends out one pulse and steady wiggling sends out a wave, both moving away at \(c\).</figcaption>
</figure>

### What does a plane wave look like?

Let's look at the simplest solution to the wave equation, a **plane wave** travelling along $$z$$. The electric field points along $$x$$, the magnetic field along $$y$$, and both oscillate in step, at right angles to each other and to the direction of travel:

$$
\vec{E} = E_0 \cos(kz - \omega t) \, \hat{x}, \qquad \vec{B} = \frac{E_0}{c} \cos(kz - \omega t) \, \hat{y}
$$

<figure class="viz" data-viz="em-wave-3d" data-label="3D view of an electromagnetic plane wave">
  <div class="viz-stage"></div>
  <figcaption>Drag to rotate. The arrows show \(\vec{E}\) (red) and \(\vec{B}\) (blue) at points along the beam, each flapping back and forth in its own plane. Switch to <b>plane wave</b> to see the same wave on many parallel lines at once.</figcaption>
</figure>

The arrows only show the field direction and magnitude along one line. To get a plane wave, extend this single line to a whole plane, the same way a plane is made up of many parallel lines.

### What does a moving wave look like?

Back to the wave from above, with just the electric field:

$$
\vec{E}(z, t) = E_0 \cos(kz - \omega t)\, \hat{x}
$$

- $$E_0$$ is the **amplitude**.
- $$k$$ is the **wavenumber**.
- $$\omega$$ is the **angular frequency**.
- $$\hat{x}$$ is the direction the field points.

The expression inside the cosine, $$\phi = kz - \omega t$$, is the **phase**. Wherever $$\phi = 0$$ there's a crest, and wherever $$\phi = \pi$$ there's a trough. There are a few ways to look at this equation:

- **Hold $$t$$ fixed.** The phase changes across $$z$$, and you get a snapshot of the wave across space. It repeats every wavelength, $$\lambda = 2\pi / k$$.
- **Hold $$z$$ fixed.** Stand at one spot. The phase changes as time passes, and the field magnitude changes. It repeats every period, $$T = 2\pi / \omega$$.
- **Let both vary.** The wave travels.

A real wave can't go on forever. Switch a laser on and then off again, and what comes out is a **short pulse**, a burst of the same wave with a start and an end. Inside the burst the field oscillates exactly like the endless wave, and before and after it the field is zero. Watching a pulse makes it easier to see that something is actually moving.

<figure class="viz" data-viz="wave-anatomy" data-label="A travelling wave, viewed four ways">
  <div class="viz-stage"></div>
  <figcaption>The same wave, \(E_0 \cos(kz - \omega t)\), viewed four ways. Switch between them with the buttons, and switch to a short pulse to see a wave that starts and stops.</figcaption>
</figure>

### Phase velocity

To follow one crest, follow one value of the phase:

$$
kz - \omega t = \text{constant}
$$

**Why a constant?** The height of the wave at any point depends only on the phase. Two places, or two moments, with the same phase have the same height and the same slope, so they're the same feature of the wave (look at the short pulse in the figure above with **phase fixed**, where the red dot stays on the same crest).

### How fast does one crest move?

Suppose we track the crest with phase $$0$$:

$$
\underbrace{kz - \omega t}_{\text{phase}} = 0
$$

At $$t = 0$$:

$$
kz = 0 \implies z = 0
$$

At a later time:

$$
kz - \omega t = 0 \implies \boxed{z = \frac{\omega}{k}\, t}
$$

The crest moves to the right with speed:

$$
\boxed{v_p = \frac{dz}{dt} = \frac{\omega}{k}}
$$

Any other crest, $$kz - \omega t = C$$, gives $$z = (\omega t + C)/k$$ and the same speed. That's the **phase velocity**. In vacuum $$\omega / k = c$$. Since $$\omega = 2\pi f$$ and $$k = 2\pi / \lambda$$, this gives the familiar equation:

$$
v_p = f \lambda
$$

The minus sign in $$kz - \omega t$$ is what makes the wave travel toward $$+z$$. As $$t$$ grows, $$z$$ has to grow to keep the phase the same. With $$kz + \omega t$$, the wave travels toward $$-z$$.

### Why light slows down in glass, the refractive index

Here's the chain of thought, starting off with an oscillating EM field.

**1. Bound electrons move like masses on springs.** The electrons in glass are bound to their atoms, and because they carry charge, the light's electric field pushes them back and forth. A good way to picture it is a mass on a spring:

$$
m \frac{d^2 x}{dt^2} = \underbrace{-\kappa x}_{\text{spring pulls back}} + \underbrace{q E_0 \cos\omega t}_{\text{light pushes}}
$$

**2. Dipoles add up to a polarization $$\vec{P}$$.** A displaced electron and its nucleus form a tiny **dipole**, a plus and a minus charge pulled slightly apart. Add up all the dipoles in each cubic metre and you get the **polarization** $$\vec{P}$$.

**3. Susceptibility and permittivity.** The **susceptibility** $$\chi$$, a plain number, says how easily the material polarizes, $$\vec{P} = \varepsilon_0 \chi \vec{E}$$, and the **permittivity** $$\varepsilon = \varepsilon_0 (1 + \chi)$$ says how strongly the vacuum and the material's electrons together respond to an electric field. The constants $$\varepsilon_0$$ and $$\mu_0$$ are measured in the lab, and $$\chi$$ is measured for each material (for glass, $$\chi \approx 1.3$$).

**4. Relative permittivity.** It's defined as:

$$
\varepsilon_r = \frac{\varepsilon}{\varepsilon_0} = 1 + \chi
$$

It represents how many times more strongly the material responds to an electric field than empty space does. For vacuum $$\varepsilon_r = 1$$, and for glass it's about $$2.3$$.

### What does permittivity have to do with the speed of light?

**5. Refractive index.** The refractive index $$n$$ is defined as how many times slower the crests move in a material than in vacuum:

$$
n = \frac{c}{v_p}
$$

We can get it from the wave equation. Inside a non-magnetic material, Maxwell's equations look the same as in vacuum, except $$\varepsilon_0$$ becomes $$\varepsilon = \varepsilon_0 \varepsilon_r$$. So the wave equation becomes:

$$
\nabla^2 \vec{E} = \mu_0 \varepsilon_0 \varepsilon_r \frac{\partial^2 \vec{E}}{\partial t^2}
$$

Compared with vacuum, the right side is $$\varepsilon_r$$ times bigger, and the wave now moves at $$v_p = 1/\sqrt{\mu_0 \varepsilon_0 \varepsilon_r} = c/\sqrt{\varepsilon_r}$$. So the wave is slower by a factor of $$\sqrt{\varepsilon_r}$$, and that factor is exactly what we defined as the refractive index:

$$
n = \frac{c}{v_p} = \sqrt{\varepsilon_r} = \sqrt{1 + \chi}
$$

Connecting everything together. When light enters glass, its electric field pushes and pulls on electrons bound to atoms, causing them to oscillate. These oscillating charges produce electromagnetic waves of their own, which interfere with the original wave. The result is a wave whose crests are progressively shifted backward compared with light travelling through a vacuum. We'd notice this if we measured it ourselves, and it takes (quite a lot of) theory to explain why. We describe this behaviour using the refractive index, $$n$$, which tells us how much slower the phase of light propagates through a material compared with a vacuum.

### Snell's law

When light hits a boundary at an angle, it bends. Snell's law says by how much, and it also comes from Maxwell's equations.

First, the **wave vector**. $$k$$ is really a vector, $$\vec{k}$$, pointing in the direction the wave travels, with length $$\lvert \vec{k} \rvert = 2\pi / \lambda$$. Frequency doesn't change when light enters a material, but the crests bunch up by a factor of $$n$$, so $$\lambda = \lambda_0 / n$$ and $$\lvert \vec{k} \rvert = n k_0$$, where $$k_0 = 2\pi / \lambda_0$$ is the vacuum value.

Second, Maxwell's equations say something important at a boundary. The part of $$\vec{E}$$ running along the surface has to be the same on both sides.

From there, light hitting the surface makes three waves (incident, reflected and transmitted). The matching has to hold at every point along the surface, at every moment. That only works if all three waves have the same frequency and the same spacing of crests along the surface, which means the same component of $$\vec{k}$$ along the surface:

$$
k_1 \sin\theta_1 = k_1 \sin\theta_r = k_2 \sin\theta_2
$$

The first equality says the angle of reflection equals the angle of incidence. With $$k = n k_0$$, the second is Snell's law:

$$
n_1 \sin\theta_1 = n_2 \sin\theta_2
$$

<figure class="viz" data-viz="snell-wavefronts" data-label="Crests matching along the boundary">
  <div class="viz-stage"></div>
  <figcaption>The red lines are wave crests. Solid lines are the incoming wave (in air, above) and the transmitted wave (in glass, below), and dashed lines are the reflected wave. In glass the crests are packed closer together, but where each set meets the surface, the crests land on the same points (the black dots).</figcaption>
</figure>

### The critical angle

Going from a high index to a low one (glass into air, silicon into silica), light bends away from the normal, so tilting the incoming ray eventually makes the outgoing ray skim along the surface at $$90^\circ$$. That incoming angle is the **critical angle**:

$$
\sin\theta_c = \frac{n_2}{n_1}
$$

Past that angle, Snell's law would need $$\sin\theta_2 > 1$$, and no angle satisfies that. No light gets through, and all of it reflects. This is **total internal reflection**.

- Glass into air, $$\theta_c = \arcsin(1/1.5) \approx 41.8^\circ$$
- Silicon into silica, $$\theta_c = \arcsin(1.44/3.48) \approx 24.4^\circ$$

<figure class="viz" data-viz="snell" data-label="Snell's law and total internal reflection">
  <div class="viz-stage"></div>
  <figcaption>Change the angle of the incoming ray and the pair of materials. Going from high to low index, push the angle past \(\theta_c\) and the transmitted ray disappears.</figcaption>
</figure>

This is the whole trick behind a waveguide, a strip of high-index material (the **core**) surrounded by low-index material (the **cladding**). Light inside that strikes the walls at a shallow enough angle reflects totally, every time, and stays trapped.

And Snell's law shows how dispersion will come in. The amount of bending depends on $$n$$. If $$n$$ is different for different colours, each colour of light bends by a different amount.

### Chromatic dispersion - a cool unlock

Have you seen this before? Shine white light into a glass prism, and a rainbow fans out of the other side. That happens because the refractive index depends on wavelength, $$n = n(\lambda)$$, so waves with different wavelengths (crest spacings) bend by different amounts. Dispersion has two visible consequences:

- **Colours bend by different amounts.** That's the prism.
- **Colours travel at different speeds.** That spreads out pulses of light.

White light contains every visible colour. At each face of the prism, Snell's law applies with that colour's own $$n(\lambda)$$.

<figure class="viz" data-viz="prism" data-label="White light and a laser through a glass prism">
  <div class="viz-stage"></div>
  <figcaption>Light traced through a glass prism. Real glass spreads the colours only slightly, so the slider can exaggerate the effect. Switch to the laser and the beam just bends without splitting.</figcaption>
</figure>

Shine a laser pointer through a prism and you won't get a rainbow. A laser emits essentially one wavelength, so the beam bends and comes out as a single dot of the same colour. A rainbow needs light that already contains many wavelengths, such as sunlight, a white LED, or a special broadband laser called a supercontinuum source. This will matter later. Photonic links use lasers because their light sits in a very narrow range of wavelengths, and they pick that wavelength where dispersion is close to zero, so the light carrying the data barely spreads.

### How does light transfer data?

Information travels as pulses of light. A short burst is built from a band of frequencies added together, and each of them has its own phase velocity. Here's how, step by step.

A laser left on is a single, pure frequency $$f_c$$, called the **carrier**. At $$1310 \text{ nm}$$ that's about $$229 \text{ THz}$$. At one point in space, its field is:

$$
E(t) = \cos(2\pi f_c t)
$$

To send data, we multiply it by a **data signal** $$m(t)$$, which is $$1$$ while the bit is a one and $$0$$ while it's a zero:

$$
E(t) = m(t) \cos(2\pi f_c t)
$$

The data is much slower than the light. At $$50 \text{ Gb/s}$$ each bit lasts $$20 \text{ ps}$$.

### How many frequencies are in one bit?

One bit, a square pulse lasting $$T$$, contains a whole band of frequencies around $$f_c$$. Its spectrum (the Fourier transform of a square pulse) is a sinc shape centred on the carrier:

$$
S_1(f) \propto \frac{\sin\big(\pi (f - f_c) T\big)}{\pi (f - f_c) T}
$$

<figure class="viz" data-viz="spectrum" data-label="A laser line, and the spectrum of a square pulse">
  <div class="viz-stage"></div>
  <figcaption>The top shows the light's field over time, and the bottom shows its spectrum (how much of each frequency it contains). A laser left on is one line at \(f_c\). Chop it into a square pulse and the line spreads into a sinc, and the shorter the pulse, the wider the sinc.</figcaption>
</figure>

A stream of bits is a sum of these pulses, each switched on at a different time $$t_k$$. Shifting a pulse in time doesn't change the size of its sinc, only its phase. So the spectrum of the whole stream is one sinc multiplied by a sum of phases, one for each bit that's a one:

$$
S(f) = S_1(f) \sum_{k \,:\, \text{bit } k = 1} e^{-i 2\pi (f - f_c) t_k}
$$

Each one-bit adds another copy of the same sinc, and the phases make the copies add up at some frequencies and cancel at others. Together they fill a continuous band around the laser line.

<figure class="viz" data-viz="modulation" data-label="A data signal on a laser, and its spectrum">
  <div class="viz-stage"></div>
  <figcaption>Click the bits to change the data. From the top, the data signal \(m(t)\), the laser \(\cos(2\pi f_c t)\), what's actually sent, \(m(t)\cos(2\pi f_c t)\), and its spectrum. The dashed curve is one bit's sinc times the number of ones, and the solid curve is the real sum. The laser is drawn only \(6\) times faster than the data. Really it's about \(4600\) times faster.</figcaption>
</figure>

### How fast does the data itself travel?

The data doesn't travel at the speed of the crests, but at the speed of the pulse as a whole, called the **group velocity**. To see why the two can differ, build a pulse the other way around. Start with one frequency and keep adding frequencies close to it. Two make beats. Many cancel each other almost everywhere, except in short bursts where they all line up in step.

<figure class="viz" data-viz="add-frequencies" data-label="Adding more and more nearby frequencies">
  <div class="viz-stage"></div>
  <figcaption>Waves at evenly spaced frequencies, all in step at the centre, added together. One frequency is a pure wave, two give beats, and many give sharp, isolated pulses. The more frequencies (the wider the band), the shorter each pulse.</figcaption>
</figure>

The pulse sits wherever those components line up and add in step. That location moves at the **group velocity**.

### Beats and group velocity

The simplest case is two waves with slightly different frequencies. Added together, they make **beats**, a fast wave inside a slowly varying envelope:

$$
\cos(k_1 z - \omega_1 t) + \cos(k_2 z - \omega_2 t) = 2 \cos\!\left(\frac{\Delta k}{2} z - \frac{\Delta \omega}{2} t\right) \cos(\bar{k} z - \bar{\omega} t)
$$

The fast wave inside moves at $$\bar{\omega} / \bar{k}$$, the phase velocity. The envelope moves at $$\Delta\omega / \Delta k$$. For a smooth band of frequencies, that becomes a derivative:

$$
v_g = \frac{d\omega}{dk}
$$

Inside a material, $$k = n(\omega) \, \omega / c$$. Differentiating gives:

$$
v_g = \frac{c}{n_g}, \qquad n_g = n + \omega \frac{dn}{d\omega} = n - \lambda \frac{dn}{d\lambda}
$$

$$n_g$$ is the **group index**. With normal dispersion, $$n$$ falls as $$\lambda$$ grows, so $$n_g > n$$ and the pulse moves slower than the crests inside it. For silica at $$1550 \text{ nm}$$, $$n \approx 1.444$$ and $$n_g \approx 1.462$$. As it travels, the pulse's peak also flattens out and spreads, because the frequencies inside it don't all move at exactly the same group velocity.

<figure class="viz" data-viz="pulse" data-label="Phase velocity and group velocity of a pulse">
  <div class="viz-stage"></div>
  <figcaption>A pulse built from many frequencies. The red dot rides one crest (phase velocity), and the dark triangle rides the envelope (group velocity). In vacuum they move together. In glass the crests outrun the envelope.</figcaption>
</figure>

### Pulse spreading - why 1310 nm?

The group velocity itself changes with wavelength. A pulse holds a small band of wavelengths, so its parts arrive at slightly different times and the pulse spreads out. Fibre makers measure this with the dispersion parameter $$D$$, in $$\text{ps}/(\text{nm} \cdot \text{km})$$. For standard single-mode fibre, $$D$$ crosses zero near $$1310 \text{ nm}$$.

<figure class="viz" data-viz="dispersion-curve" data-label="Dispersion of standard single-mode fibre against wavelength">
  <div class="viz-stage"></div>
  <figcaption>Dispersion of standard single-mode fibre against wavelength, using Corning's SMF-28 spec (zero dispersion between \(1304\) and \(1324\) nm). The O-band around \(1310\) nm sits at the zero dispersion crossing, and the C-band used for long-haul telecom sits near \(17\) ps/(nm·km).</figcaption>
</figure>

**Why dispersion matters.** At $$50 \text{ Gb/s}$$ on one wavelength, each bit gets a $$20 \text{ ps}$$ time slot. Switching the laser on and off that fast widens its spectrum (the sinc from earlier) to cover about $$0.4 \text{ nm}$$ of wavelengths. At $$1550 \text{ nm}$$, $$D \approx 17 \text{ ps}/(\text{nm} \cdot \text{km})$$, so after $$2 \text{ km}$$ each pulse smears by about

$$
\Delta\tau = D \, L \, \Delta\lambda \approx 17 \times 2 \times 0.4 \approx 14 \text{ ps}
$$

That's most of a bit slot, so neighbouring bits blur into each other, and a few kilometres further the receiver starts misreading them.

<figure class="viz" data-viz="bit-spreading" data-label="Bits blurring together as they travel down fibre">
  <div class="viz-stage"></div>
  <figcaption>A row of bits sent down standard fibre at \(50\) Gb/s. Slide the distance and switch the wavelength. At \(1550\) nm the pulses spread into each other's slots, and past a few kilometres some bits are read wrong. At \(1310\) nm they stay sharp. The dashed line is the threshold between reading a \(0\) and a \(1\).</figcaption>
</figure>

The smearing is predictable, so it can be undone, but only by adding something to every link. Either a spool of special fibre with the opposite dispersion, which adds loss and has to be matched to each link's length, or a signal-processing chip at the receiver that computes the blur back out, which burns power and adds delay. A datacenter has hundreds of thousands of links, so that cost multiplies. At $$1310 \text{ nm}$$, $$D \approx 0$$ and you skip it.

### Why not use 1550 nm?

Datacenter optics, including Lightmatter's photonic interconnects, work in the **O-band** around $$1310 \text{ nm}$$. Lightmatter's $$16$$-wavelength source, for example, is centred at $$1310 \text{ nm}$$ on standard single-mode fibre.

- **Zero dispersion.** In the dispersion graph above, $$D$$ for standard single-mode fibre crosses zero at about $$1310 \text{ nm}$$. At that point pulses barely spread, and short links don't need dispersion compensation. When many wavelengths share one fibre, keeping all of them near zero dispersion matters even more.
- **Silicon is transparent there.** Silicon absorbs light with photon energy above its bandgap of $$1.12 \text{ eV}$$, equivalent to wavelengths shorter than about $$1.1\ \mu\text{m}$$. At $$1310 \text{ nm}$$ the photons don't carry enough energy to be absorbed, so the light passes straight through silicon, the same way visible light passes through a window. That's what lets silicon itself be the waveguide.
- **Loss doesn't matter much over short distances.** Fibre loses the least light around $$1550 \text{ nm}$$ (about $$0.2 \text{ dB/km}$$, against about $$0.33 \text{ dB/km}$$ at $$1310 \text{ nm}$$), which is why long-haul telecom uses $$1550 \text{ nm}$$. Datacenter links are at most a few kilometres, so the extra loss barely matters, and low dispersion matters more.

## Section 2 - how does a ring work?

Now, we move onto the real bread and butter, the fundamental unit behind how photonics ICs work. I kind of cheated earlier when I explained how light transfers data. I had a laser which was always on, multiplied it by a bunch of $$1$$s and $$0$$s, then spent quite a bit of time explaining what happens to the pulse as it travels down the fibre.

How did I do the multiplication?

Say I have a laser pointed into one end of a waveguide, and I'm measuring how much light comes out the other end. I'm going to take another waveguide, bend it into a circle and put it really close to the first one. The two don't touch.

<figure>
  <a href="images/all-pass-ring.svg"><img src="images/all-pass-ring.svg" loading="lazy" width="1213" height="967" style="width:32rem;height:auto" alt="Light travels to the right along the straight bus. Some couples into the ring below, travels clockwise and comes back to the same coupler."></a>
  <figcaption>The straight waveguide is called the bus. \(E_i\) is the electric field I send into the input port on the left and \(E_t\) is the field I get out of the through port on the right. The coloured arrows are different wavelengths. For now just pick one.</figcaption>
</figure>

The dotted line is where the two waveguides come closest. This is called the **coupler**. I've exaggerated the gap quite a bit here. Follow the arrows clockwise around the ring. $$E_a$$ is the field just **after** the coupler and $$E_b$$ is the field just **before** it gets back to the coupler.

### How does light even get into the ring?

I just spent an entire section explaining how light stays trapped in a waveguide. If all of it reflects back into the silicon, how does any of it get out?

Going back to Snell's law, what did we actually prove? That past the critical angle, there's no angle at which a wave can propagate away from the silicon into the glass. I never actually solved for what the electric field looks like in the glass.

### How close together can the crests get?

Remember the black dots in the diagram for Snell's law? Those were the points where the crests met the surface. The dots had to line up on both sides.

Say I shine a laser from inside the silicon straight at the glass, perpendicular to the surface. An entire crest hits the surface at once. Now I start tilting the laser. If I freeze time, I can see a whole bunch of crests intersecting the surface. The further I tilt the laser, the closer together those dots get.

How close together can I get them on the glass side?

Imagine drawing two parallel lines one wavelength apart on a piece of paper. Draw another line across both of them and measure the distance between the two intersections. The shortest distance I can possibly get is one wavelength, when I draw the line perpendicular to the crests.

If that line is the surface of the silicon, the wave in the glass is now travelling parallel to it. **This is what happens at the critical angle.**

The wavelength in silicon is shorter than it is in glass, so I can keep tilting the laser and get the dots even closer together on the silicon side. How's the glass supposed to match that spacing?

### What has to match at the boundary?

Let's put some math to this. Say $$z$$ runs along the waveguide and $$x$$ points out of the silicon into the glass. I'll call the component of the wave vector along the surface $$\beta$$. The distance between two consecutive dots is $$2\pi/\beta$$, so $$\beta$$ has to be the same on both sides.

On the silicon side, if I measure the angle $$\theta$$ from the normal, I already know what $$\beta$$ is.

$$
\beta = n_\text{Si} k_0 \sin\theta
$$

On the glass side, the length of the wave vector is $$n_\text{clad}k_0$$. Call its component perpendicular to the surface $$k_x$$. By Pythagoras,

$$
k_x^2 + \beta^2 = (n_\text{clad}k_0)^2
$$

As I tilt the laser, $$\beta$$ gets larger and $$k_x$$ gets smaller. At the critical angle, $$\beta = n_\text{clad}k_0$$ and $$k_x = 0$$. There's our wave travelling along the surface.

### The evanescent field

Tilt it a little further and $$k_x^2$$ is negative. What does it even mean for one component of the wave vector to be imaginary?

Let's write $$k_x = i\alpha$$, where $$\alpha = \sqrt{\beta^2 - (n_\text{clad}k_0)^2}$$, and plug it into our plane wave. I'm using $$e^{i\theta} = \cos\theta + i\sin\theta$$ and taking the real part at the end.

$$
\begin{aligned}
E &= \text{Re}\left[E_0 e^{i(k_x x + \beta z - \omega t)}\right] \\
  &= E_0 e^{-\alpha x}\cos(\beta z - \omega t)
\end{aligned}
$$

It's the exact same sinusoid travelling along the waveguide! Except as I move away from the silicon, the amplitude decays exponentially. The other solution grows exponentially all the way out to infinity, so we can discard it for an isolated waveguide. Same type of first principles thinking you see for the electron in a potential well from quantum mechanics.

This is called an **evanescent field**.

<figure class="viz" id="evanescent-field" data-viz="evanescent-field" data-label="Electric field across a silicon slab surrounded by glass or air. The fundamental mode oscillates as one lobe. The first higher mode in a thicker slab has two lobes and a stationary zero at the centre.">
  <div class="viz-stage"></div>
  <figcaption>Imagine looking straight into the end of the waveguide. The shaded part is silicon. The black curve is the electric field at one instant and the dotted curves show its two extremes. The red dot is at the surface and the blue one is \(100\text{ nm}\) outside the silicon. Start with glass on both sides.</figcaption>
</figure>

Leave it on $$160\text{ nm}$$ for a second. Say I put one probe right at the surface and another $$100\text{ nm}$$ out. Which one sees the peak first?

They see it at the exact same time. In the glass the distance from the surface only shows up in the exponential.

### Guided modes and nodes

Now switch to $$320\text{ nm}$$ and look right in the middle of the silicon. What would I measure if I put a third probe there?

Zero. This is called a **node**. In the first example the entire field goes through zero twice a cycle, but there's nowhere inside the silicon where it *stays* zero.

I can't just draw any field pattern I want inside the silicon. It has to join up with the exponentially decaying field on *both* sides. For the polarization shown here, the electric field and its slope have to match at each surface. Only certain patterns work. These are the guided modes.

The first one is the **fundamental mode**, $$\mathrm{TE}_0$$. The zero tells me how many nodes there are across the slab. How many modes I can fit depends on the geometry of the waveguide.

TE stands for **transverse electric**. In our slab the electric field oscillates along $$y$$, perpendicular to the direction the light travels down the waveguide ($$z$$).

### Does the evanescent field carry any power?

To figure out which way the energy is going I need the magnetic field too. In glass, the **Poynting vector**, $$\vec S = (\vec E \times \vec B)/\mu_0$$, tells me how much power is flowing per unit area and in which direction.

The $$x$$ component of $$\vec S$$ keeps changing sign. Assuming no absorption, as much energy flows back towards the silicon as flows out over a cycle. The $$z$$ component, on the other hand, never goes negative. So the evanescent field carries power *along* the waveguide even though on average I lose no power through the side of it. If I walk across the aisle of a moving train and back, I'm right back in my seat but quite a bit further down the tracks.

### Waveguide dispersion

Go back to [the animation](#evanescent-field) and switch to $$160\text{ nm}$$ with glass on both sides. At $$1310\text{ nm}$$, the amplitude of the field $$100\text{ nm}$$ out is about $$33\%$$ of what it is at the surface. Move the slider to $$1550\text{ nm}$$ and it's $$42\%$$.

Now look at the group index in the bottom right. It went from $$3.53$$ to $$3.45$$. How's that possible? I hardcoded the refractive index of silicon to be $$3.48$$ and glass to be $$1.44$$ for *every* wavelength.

Well, what did I keep constant? The silicon is still $$160\text{ nm}$$ thick. But how thick is that in wavelengths? At the longer wavelength the same piece of silicon looks thinner and more of the field sticks out into the glass.

Remember how we figured out the speed of a pulse? We took two slightly different frequencies and looked at how quickly their crests got out of step with each other. In the waveguide, the phase each one picks up over a distance $$L$$ is $$\beta L$$. So I can do the exact same calculation as before, replacing $$k$$ with $$\beta$$.

$$
v_g = \frac{d\omega}{d\beta}, \qquad n_g = c\frac{d\beta}{d\omega}
$$

In a big block of glass with a constant refractive index, $$\beta = n\omega/c$$. The slope is always $$n/c$$. In the waveguide I have to find the $$\beta$$ that makes the field inside the silicon match the decaying field on both sides. Do this for a bunch of frequencies and plot $$\beta$$ against $$\omega$$. The slope actually changes as I go along the curve! This is **waveguide dispersion**.

Here's what I found pretty cool. Leave the wavelength at $$1550\text{ nm}$$ and switch the glass to air. The group index goes *up* to $$3.50$$. Say I send a pulse down $$1\text{ cm}$$ of this waveguide. It takes about $$115.0\text{ ps}$$ with glass on either side and $$116.7\text{ ps}$$ with air. I can change how long it takes the pulse to get to the other end just by changing what's *outside* the silicon!

**The field sticking out of the silicon is part of the very same wave I said was trapped inside it, so what I put out there can change how fast the pulse travels down the waveguide.**

### Coupling across the gap

Now put another piece of silicon within that exponentially decaying field. The electric field is oscillating the electrons in the second piece of silicon as well (evanescent wave has non-zero electric field amplitude). Light can "transfer" between the two waveguides.

<figure>
  <img src="ring-fdtd-field.png" loading="lazy" width="3200" height="1800" style="height:auto" alt="Simulated radial electric field around a silicon ring and across a slice of its waveguide. The field extends outside the rectangular silicon core.">
  <figcaption>The electric field from a simulation in Meep for an isolated ring. On the right, imagine slicing through the ring and looking into the waveguide. The dark outline is the silicon. You can see some red on the outside of it.</figcaption>
</figure>

### What happens after one lap?

Imagine unrolling the ring into a straight line. Say I can fit exactly $$8$$ wavelengths along this line. If I start at a crest, I'll end at a crest. If the ends back come back together at the same amplitude, and the light coming around the ring is perfectly in phase with the new light entering it.

What if I could fit $$8.5$$ wavelengths? Now I'd end at a trough. And after another lap I'd be back at a crest. So as I keep feeding light into the ring, the contributions from consecutive laps will tend to cancel each other out.

<figure class="viz" data-viz="ring-laps" data-label="Four successive trips around an unrolled ring and the sum of the electric fields">
  <div class="viz-stage"></div>
  <figcaption>The first four rows are the same length of waveguide. Follow the end of one row to the start of the next, then add the fields vertically. Try \(8\), \(8.5\) and \(9\) wavelengths. I've left out losses here.</figcaption>
</figure>

### Which wavelength fits around the ring?

A pattern of fields that propagates down a uniform waveguide without changing its cross sectional shape is called a **mode**. We can solve Maxwell's equations on that cross section to get $$\beta$$ for a particular mode. We give $$\beta/k_0$$ a name, the **effective index** $$n_\text{eff}$$. So the distance between crests along the waveguide is

$$
\lambda_\text{guide} = \frac{2\pi}{\beta} = \frac{\lambda_0}{n_\text{eff}}
$$

For a ring of radius $$R$$ and circumference $$L = 2\pi R$$, the phase accumulated in one trip is $$\phi = \beta L$$. We get constructive interference whenever we fit a whole number $$m$$ of wavelengths around the ring.

$$
\phi = 2\pi m \quad\Longleftrightarrow\quad n_\text{eff} L = m\lambda_0
$$

This is **resonance**.

### Why is it dark at the output when there's the most light in the ring?

I found this part a bit unintuitive. Suppose some light goes around the ring and couples back into the straight waveguide. If I picked the circumference specifically so that all the waves add up constructively, shouldn't I see a really bright spot at the output?

There's a phase change I haven't accounted for yet. It happens when light crosses the gap.

### Even and odd modes

This is probably the most unintuitive part, I couldn't think of a way to explain this without overcomplicating it. Here goes - The electric fields in the two guides can oscillate in phase, or exactly out of phase. Call these the even and odd modes. To see where it comes from, straighten out the small portion of the ring beside the bus. For simplicity take two identical parallel waveguides.

How would I get light in just the top waveguide, i.e. the bus? Add the two.

$$
\frac{1}{2}\begin{pmatrix}1\\1\end{pmatrix}
+ \frac{1}{2}\begin{pmatrix}1\\-1\end{pmatrix}
= \begin{pmatrix}1\\0\end{pmatrix}
$$

The two modes have different field distributions in the gap, and slightly different propagation constants. So as they travel they get out of phase. Say the even mode has accumulated a phase delay of $$\theta$$ more than the average, and the odd mode $$\theta$$ less.

One small detail so the signs match my drawings. I can write the exact same wave as $$\cos(kz - \omega t)$$ or $$\cos(\omega t - kz)$$. I'm using the second one here, so travelling a distance $$z$$ gives me a factor of $$e^{-ikz}$$. Factoring out the phase common to both modes, the fields are

$$
\begin{aligned}
E_\text{bus} &= \frac{e^{-i\theta}+e^{i\theta}}{2} = \cos\theta \\
E_\text{ring} &= \frac{e^{-i\theta}-e^{i\theta}}{2} = -i\sin\theta
\end{aligned}
$$

The $$-i$$ is pretty important. Light that crosses is a quarter cycle out of phase with light that goes straight. To get from the bus into the ring and back onto the bus, it has to cross **twice**. $$(-i)^2 = -1$$. So at resonance all the contributions coming back out of the ring add up constructively with each other, and destructively with the light that went straight!

### How much light actually makes it through?

Go back to the drawing at the start of this section. Let's give the input field $$E_i$$ an amplitude of $$1$$. At the coupler, the part that goes straight gets multiplied by $$t = \cos\theta$$ and the part that crosses by $$-i\kappa = -i\sin\theta$$. Power is proportional to the squared magnitude of the field, so $$t^2 + \kappa^2 = 1$$.

Say the field keeps a fraction $$a$$ of its amplitude in one lap and picks up a phase delay $$\phi$$. So $$E_b = ae^{-i\phi} E_a$$. I used $$j$$ in the drawing for the same imaginary number I've been calling $$i$$.

Call that whole factor $$u = ae^{-i\phi}$$. Let's count all the ways light gets to the through port.

- Goes straight through. $$t$$
- Crosses into the ring, goes around once, crosses back. $$(-i\kappa)u(-i\kappa) = -\kappa^2 u$$
- Goes around twice. It has to stay in the ring at the coupler once, so we get $$-\kappa^2 u(tu)$$
- Goes around three times. $$-\kappa^2 u(tu)^2$$

It's a geometric series. With the laser left on long enough for the field to settle,

$$
\begin{aligned}
E_t &= t - \kappa^2 u \left(1 + tu + (tu)^2 + \ldots\right) \\
 &= t - \frac{(1-t^2)u}{1-tu} = \frac{t-u}{1-tu}
\end{aligned}
$$

### Critical coupling

At resonance $$u=a$$. If $$a=t$$, the numerator is zero and absolutely no light comes out the other end. This is called **critical coupling**.

But wait, where did all the energy go?

<figure class="viz" data-viz="ring-power" data-label="Through power and power circulating in a ring for different amounts of round trip loss">
  <div class="viz-stage"></div>
  <figcaption>I've fixed the coupler so \(10\%\) of the power crosses on each pass. Change how much power the ring loses per lap. The bottom plot is the power circulating just after the coupler, divided by the input power.</figcaption>
</figure>

We can do the same sum just *inside* the ring. To get there the light only has to cross once.

$$
E_a = -i\kappa\left(1 + tu + (tu)^2 + \ldots\right) = \frac{-i\kappa}{1-tu}
$$

Try setting the loss to zero. $$a=1$$, so at resonance the field at the output is $$(t-1)/(1-t) = -1$$. The power is $$1$$. In fact if I take the magnitude squared of $$E_t$$, I get $$1$$ at *every* wavelength. I can have a ton of light circulating in the ring and a power meter at the output wouldn't even tell me there's a ring there. That's where the name **all-pass** in the drawing comes from. All the wavelengths get through, even though their phases change.

Now try critical coupling. With $$a=t$$ and $$\kappa^2=0.1$$, the circulating power at resonance is $$\kappa^2/(1-t^2)^2 = 1/\kappa^2 = 10$$ times the input power. For every $$1\text{ mW}$$ I send in, there's $$10\text{ mW}$$ circulating past a point in the ring. Lose $$10\%$$ of that every lap and I've accounted for the entire $$1\text{ mW}$$. I was counting the same light passing the same point multiple times.

### The add-drop ring

Some power gets absorbed and some scatters away. I can also deliberately take light out by putting a second waveguide on the other side of the ring. This is called an add-drop ring. Now I can measure some of the circulating light at the **drop port**. We'll need this later.

### How do I send a bit?

So far I've been varying the wavelength of the laser. What I'd actually like to do is leave the laser alone and move the dip back and forth.

Looking at $$m\lambda_0 = n_\text{eff}L$$, I could physically stretch the ring. Or I could change the refractive index. Remember all the way back when we modelled an electron bound to an atom as a mass on a spring? What if the electron was free to move around?

### What happens if the electrons are free to move?

For a free electron of effective mass $$m^*$$ and charge $$-e$$, take away the spring and ignore collisions for now. In an electric field $$E_0\cos\omega t$$,

$$
m^* \frac{d^2x}{dt^2} = -e E_0\cos\omega t
\quad\Rightarrow\quad
x(t) = \frac{e E_0}{m^*\omega^2}\cos\omega t
$$

That's the oscillating part of the displacement. Multiply by the charge and the number of free electrons per unit volume $$N$$ to get their contribution to the polarization.

$$
P = -Nex = -\frac{Ne^2}{m^*\omega^2} E
$$

Notice the negative sign! Since $$P = \varepsilon_0\chi E$$ and $$n^2 = 1 + \chi$$, adding free electrons actually *decreases* the refractive index. Holes contribute with the same sign since the charge gets squared.

### Moving the resonance with a PN junction

We can build a PN junction right into the waveguide. Where the p and n regions meet there's a region depleted of mobile electrons and holes. Increasing the reverse bias widens this region. Fewer free carriers where the light is travelling means a slightly higher effective index, and the resonance shifts to a longer wavelength. This is the **plasma dispersion effect**.

How much does it shift? Let's drop the subscript on the vacuum wavelength. Keep $$m$$ and $$L$$ fixed. The effective index changes both because I applied a voltage and because we're now looking for the resonance at a slightly different wavelength.

$$
m\Delta\lambda = L\left(\Delta n_\text{voltage} +
\frac{dn_\text{eff}}{d\lambda}\Delta\lambda\right)
$$

Substitute $$m = n_\text{eff}L/\lambda$$ and collect the two terms with $$\Delta\lambda$$.

$$
\underbrace{\left(n_\text{eff}-\lambda\frac{dn_\text{eff}}{d\lambda}\right)}_{n_g}
\Delta\lambda = \lambda\Delta n_\text{voltage}
$$

Somehow the group index from the pulse spreading section shows up again, even though I haven't sent a single pulse yet.

### Where should I put the laser?

<figure class="viz" data-viz="ring-bits" data-label="Two resonance dips shifted by 65 picometres and their transmitted powers at one fixed laser wavelength">
  <div class="viz-stage"></div>
  <figcaption>Two voltages, two positions of the dip. The vertical line is the laser. Move the pair of dips together. Where would you put the laser to get the largest difference in power between a one and a zero?</figcaption>
</figure>

My first thought was to line up the laser with the resonance before applying the data signal. Say the two voltages shift the dip by equal amounts in opposite directions from there. Try setting the midpoint to zero. Even though the resonance is moving, the two power readings are identical. Move over to one of the slopes and a tiny horizontal shift gives a pretty large vertical change. The difference in power between a one and a zero is called the **optical modulation amplitude** (OMA).

In the model I'm working with, going from $$0.4$$ to $$1.7\text{ V}$$ of reverse bias moves the resonance by about $$65\text{ pm}$$. The dip is about $$340\text{ pm}$$ wide at half depth. For the figure I used two copies of the same dip, shifted relative to one another. In reality removing carriers changes the absorption as well.

So this is how we did the multiplication. Apply a voltage to a **microring modulator** (MRM), and a different amount of the laser light comes out. Our square pulse from earlier was idealized quite a bit. A zero still has light coming through, and when I switch the voltage, there's still light in the ring from the previous bit.

## Section 3 - from one ring to eight

### What is Lightmatter building?

Say I have two GPUs on different servers and I want to send the result of a computation from one to the other. At some point I have a bunch of bits as voltages on one end, and I'd like to get the same bunch of bits as voltages on the other end. In between I have a strand of glass.

So far we can send $$50\text{ Gb/s}$$ down this fibre. What if I wanted to send $$400\text{ Gb/s}$$? I could use $$8$$ fibres. But the more I/O I want off a chip, the more physical space I need along the edge of the package to attach all these fibres. There's only so much perimeter on a square.

### Eight wavelengths on one waveguide

What's especially nice about the ring is that in the process of figuring out how to turn light on and off, we ended up making something extremely selective about *which* light it turns on and off.

Shine two lasers of slightly different wavelengths into the same waveguide. Put the first wavelength on the slope of the dip and the second one far away from the dip. Now send $$1011$$ to the ring. Looking at the first wavelength I'd see bright, dim, bright, bright. Looking at the second I'd just see a laser that's been on the entire time.

So put another ring right after the first one, tuned to the second laser. I can send $$0100$$ on that one. I actually picked the complement of the first sequence on purpose. Assuming identical bright and dim levels, if I measured the total power with a slow enough detector to average out the beating between the lasers, I'd see a completely flat line. And yet I've sent data on both!

<figure class="viz" data-viz="ring-bank" data-label="Eight laser lines passing through eight rings on a shared waveguide. Each voltage bit changes the power in one channel.">
  <div class="viz-stage"></div>
  <figcaption>Click the bits to set the voltages on rings A through H for one bit period. All eight wavelengths are already there before the first ring. The bars show the power left in each wavelength as you move down the bus. For now I'm assuming each ring only affects its own wavelength. All the colours are actually infrared.</figcaption>
</figure>

This is **wavelength division multiplexing** (WDM). At the other end, separate the wavelengths *before* measuring the power. A ring with a drop port is already a wavelength filter. Tune it to one of the incoming wavelengths and send the dropped light to a photodiode. The photons absorbed in the photodiode create electron-hole pairs, which give us a current we can convert back into a voltage.

### How do I send light both ways down one fibre?

In Lightmatter's Passage EVK50, each end has a transmitter with $$8$$ modulators on one bus, and a receiver with $$8$$ channels of ring filters and photodetectors. Both ends can send data at the same time, through the *same fibre*. This is where the $$16$$ wavelengths I mentioned earlier come from.

<figure>
  <svg viewBox="0 0 360 126" width="100%" role="img" aria-label="Odd numbered channels go right at 400 gigabits per second. Even numbered channels go left at 400 gigabits per second. Neighbouring lines are 200 gigahertz apart." font-family="monospace" font-size="11">
    <path stroke="currentColor" opacity=".45" d="M10 63H350"/>
    <g stroke="#d1453b" stroke-width="3" fill="none"><path d="M22 63V38m42 25V38m42 25V38m42 25V38m42 25V38m42 25V38m42 25V38m42 25V38"/></g>
    <g stroke="#2e6fd8" stroke-width="3" fill="none"><path d="M43 63V88m42-25V88m42-25V88m42-25V88m42-25V88m42-25V88m42-25V88m42-25V88"/></g>
    <g text-anchor="middle">
      <text x="180" y="21" fill="#bc392e">400 Gb/s →</text><text x="180" y="111" fill="#275cac">← 400 Gb/s</text>
      <text x="22" y="32" fill="currentColor">1</text><text x="64" y="32" fill="currentColor">3</text><text x="316" y="32" fill="currentColor">15</text>
      <text x="43" y="101" fill="currentColor">2</text><text x="85" y="101" fill="currentColor">4</text><text x="337" y="101" fill="currentColor">16</text>
    </g>
  </svg>
  <figcaption>Frequency increases to the right. The two sets of lasers are offset by \(200\text{ GHz}\). Pick every other line and you get \(400\text{ GHz}\) spacing going one way. Each end uses a wavelength interleaver to connect its transmit and receive paths to the fibre.</figcaption>
</figure>

Every $$20\text{ ps}$$ I can send $$8$$ bits and receive another $$8$$. That's $$400\text{ Gb/s}$$ in each direction, or $$800\text{ Gb/s}$$ if I add them up.

### Doesn't a ring have multiple resonances?

This confused me for a bit when I was going through the optical model. I was under the impression that one ring corresponded to one wavelength. But in the figure with the unrolled ring, both $$8$$ and $$9$$ wavelengths worked perfectly fine. How far away is the next dip?

Going from $$m$$ to $$m+1$$ means adding $$2\pi$$ of phase around the ring. Since $$\phi=\beta L$$ and $$v_g=d\omega/d\beta$$,

$$
2\pi = L\Delta\beta \approx L\frac{\Delta\omega}{v_g}
= L\frac{2\pi\Delta f}{v_g}
$$

So the spacing in frequency, called the **free spectral range** (FSR), is approximately

$$
\Delta f = \frac{v_g}{L} = \frac{1}{T_\text{round trip}}
$$

It's just the inverse of the time a pulse takes to go around the ring.

### What stops ring A from modulating laser E?

Here's a pretty cool example. In our model we used $$1.8\text{ THz}$$, the design target for an earlier Lightmatter ring. That works out to about $$0.56\text{ ps}$$ per lap. In the time it takes to send one bit, a pulse could go around the ring $$36$$ times.

The frequency difference between lasers A and H is $$7 \times 400\text{ GHz} = 2.8\text{ THz}$$. So the next resonance of ring A is actually *inside* the range of lasers we're using.

<figure class="viz" data-viz="ring-orders" data-label="Repeated transmission dips of ring A plotted over the eight laser frequencies for adjustable free spectral range">
  <div class="viz-stage"></div>
  <figcaption>I've lined up a resonance with laser A. Try changing the FSR from \(1.8\) to \(1.6\text{ THz}\). Watch what happens to laser E.</figcaption>
</figure>

$$1800/400 = 4.5$$. The next dip falls right in between E and F. Had the FSR been $$1.6\text{ THz}$$, the two dips would line up with A and E. Now when I shift the dip to send data on A, I'm changing the power in E as well. I don't know the exact FSR of the rings in the 2026 link. This was a nice sanity check on a number we were borrowing.

Even halfway in between, the tails of the dip still affect both lasers. So in the simulator, when I get to ring B, one of the first things I need to know is how much of *each* wavelength made it past A. If $$T_A(f)$$ is the fraction of power transmitted by A at frequency $$f$$, then ignoring loss in the straight sections and reflections between rings,

$$
P_\text{out}(f) = P_\text{in}(f)\,T_A(f)\,T_B(f)\ldots T_H(f)
$$

For $$8$$ rings and $$8$$ laser lines that's $$64$$ ring and wavelength combinations. And I still have to do this for both data voltages.

### Why not make the dip as narrow as possible?

If I can make the slope steeper, I can get away with an even smaller voltage swing. I also affect the neighbouring lasers less. Seems like a win-win.

Think about what made the ring selective in the first place. Say I'm off by $$1^\circ$$ of phase every lap. After $$3$$ laps I probably wouldn't notice. After $$180$$ laps I'm adding a wave that's completely out of phase with the new light. For the ring to be sensitive to such a small change, there still has to be an appreciable amount of light left from all those laps ago.

Turn off the laser. Every lap the field gets multiplied by $$at$$ in magnitude, so if I start with $$U_0$$ joules of energy stored in the ring, after $$N$$ laps I have

$$
U_N = U_0(a^2t^2)^N
$$

Take the example from earlier where $$10\%$$ of the power couples out and $$10\%$$ of the remaining power is lost per lap. After one bit period I have $$0.9^{72} \approx 0.05\%$$ of the energy left. Now change both numbers to $$1\%$$. I still have critical coupling, except $$0.99^{72} \approx 48\%$$ of the energy is *still in the ring* when I'm trying to send the next bit!

I want the ring to remember as many laps as possible to distinguish two nearby frequencies. And I want it to forget what I just sent as quickly as possible.

## Section 4 - why did I end up simulating heat?

I initially wanted to understand how a bit gets sent in $$20\text{ ps}$$. I ended up spending quite a bit of time figuring out what happens to the ring over the next few microseconds, or even milliseconds.

Remember how little we had to move the resonance to send a bit? About $$65\text{ pm}$$. In the model, I can get roughly the same shift by warming up the silicon by **one degree**.

Silicon's refractive index increases with temperature around our operating point. So if I put a resistor beside the waveguide and run a current through it, I can tune the ring to the laser. This is really convenient since there's basically no way I'm going to fabricate eight rings and have all eight land exactly where I want them to. It's also a bit unfortunate since literally anything else heating up the chip can do the same thing.

### How do I know how hot to make the ring?

I have the luxury in a simulation of knowing exactly where the resonance is. What would I measure on the actual chip?

Remember the second waveguide we added to the ring? Put a photodiode at its drop port.

<figure>
  <a href="images/add-drop-ring.svg"><img src="images/add-drop-ring.svg" loading="lazy" width="1236" height="1167" style="width:31rem;height:auto" alt="Light goes right across the top bus, clockwise around the ring and left along the second waveguide to a photodiode at the drop port."></a>
  <figcaption>Follow the light halfway around the ring. Which way is it travelling at the bottom? To the left! That's why I put the monitor on the left. \(E_d\) is the field it sees. I could also send light in from the right through the add port, which I'm leaving unused.</figcaption>
</figure>

The little $$1$$ and $$2$$ on $$t$$ and $$\kappa$$ just tell me which coupler I'm at. Say both halves of the ring are identical. Each half gives me half the phase delay and keeps $$\sqrt{a}$$ of the amplitude. Multiply the two halves together and I'm back to $$ae^{-i\phi}$$. Except now, halfway through my lap, I also have to get past the second coupler. So I can reuse the entire calculation from section 2 by replacing $$a$$ with $$t_2 a$$.

The photodiode here measures how much light I've taken out of the ring. The one that actually reads the bits is all the way at the other end of the fibre.

### Which side of the peak am I on?

As I slowly turn up the heater, the resonance sweeps past the laser. The most light drops into the photodiode when the two line up. This gives me a reference point.

One simple controller we tried picks a fraction of that peak, say $$70\%$$, and tries to keep the photocurrent there. Why $$70\%$$? It's a parameter we can play around with. We want to sit somewhere on the slope so we get a large difference between a one and a zero.

There are two places where I'll read $$70\%$$. Say I keep heating past the peak until the reading comes back down to $$70\%$$. Now if I read $$75\%$$ I should add a bit more heat. Had I stopped the first time I saw $$70\%$$, the exact same reading of $$75\%$$ would mean I should *remove* heat.

And this is assuming the laser power hasn't changed at all. If I lose $$20\%$$ of my input light, what used to be $$70\%$$ of the peak is now $$70/80 = 87.5\%$$ of the new peak. I could be doing a perfect job of holding the photocurrent constant and slowly moving the ring to the wrong place.

### How is the light itself heating up the ring?

Earlier I said silicon is transparent at $$1310\text{ nm}$$. If the energy of a photon is less than the bandgap of silicon, how is it getting absorbed?

The bandgap tells me how much energy I need to get an electron from the valence band into the conduction band. But I just went through all the trouble of doping the silicon to make a PN junction. I already have free carriers!

Go back to the free electron equation. I conveniently ignored collisions. Include a drag force proportional to velocity, with coefficient $$b$$. Multiply both sides of the equation of motion by the velocity $$v$$.

$$
\begin{aligned}
m^*\frac{dv}{dt} &= -eE - bv \\
\frac{d}{dt}\left(\frac{1}{2}m^*v^2\right) &= -eEv - bv^2
\end{aligned}
$$

Over one cycle in steady state, the electron ends up with the same kinetic energy it started with. But $$bv^2$$ is positive regardless of which way the electron is moving. The field has to keep supplying energy, which eventually goes into heating the lattice. This is **free carrier absorption**.

### The feedback loop between light and heat

So I have a circular dependency. I need the temperature to figure out how much light is circulating in the ring. I need to know how much light is circulating to figure out how much power is absorbed. And I need the absorbed power to figure out the temperature.

Say the resonance is at a slightly shorter wavelength than the laser. A bit of heat moves it closer, so more light builds up, more gets absorbed and the ring heats up even more. On the other side of the laser the same bit of heat moves it further away and it absorbs less. All of a sudden which side of the peak I picked earlier matters quite a bit.

### What I ended up building

Here's the simulator. I wanted to be able to try different algorithms for keeping the rings aligned to their lasers, and have some idea of what would cause them to fail. My part of the project was modelling the transmitter side of the link. The controller gets sensor readings and can change the voltages on the heaters. I can separately look at what actually happened to all eight resonances.

One thing I quite like about this problem is how far apart the time scales are. Say I take a $$1\ \mu\text{s}$$ step. In that one step, each ring has already sent $$50{,}000$$ bits. How do I figure out how hot the ring got without simulating every bit?

Say the ring absorbs $$P_0$$ watts while sending a zero and $$P_1$$ watts while sending a one. If a fraction $$p$$ of the bits are ones, the total energy absorbed in a time $$\Delta t$$ is approximately

$$
E_\text{abs} = P_0(1-p)\Delta t + P_1p\Delta t
$$

So I solve for the settled optical fields twice per wavelength and take a weighted average of the **powers**. Earlier I was adding electric fields because the waves were arriving at the same time. Here I'm adding up energy absorbed at different times. This approximation misses what happens during the transitions.

### Why does a thermal model look like an RC circuit?

For a single lump of silicon with heat capacity $$C$$, it takes $$C\Delta T$$ joules to raise its temperature by $$\Delta T$$. Say it loses heat to its surroundings at a rate proportional to the temperature difference, with thermal resistance $$R_\text{th}$$ in degrees per watt. Conservation of energy gives us

$$
C\frac{dT}{dt} = P_\text{heater}+P_\text{abs}(T)
-\frac{T-T_\text{surroundings}}{R_\text{th}}
$$

This is literally the equation for an RC circuit. Temperature difference is voltage, power is current and heat capacity is capacitance. I wanted to see the heat paths in SPICE as a separate way of checking the calculations.

The actual model has a bunch of these paths. Heat from A's heater takes some time to get to A's waveguide, and even longer to get to B's. At each step we solve for a temperature and absorbed power that agree with each other. E.g. I can guess a temperature, compute the absorbed power at that temperature, then calculate how hot that amount of power would've made the ring. If I guessed $$135^\circ\text{C}$$ and got back $$136^\circ\text{C}$$, my guess was off. I can use the slope of that error to improve my guess and repeat. This is the idea behind Newton's method. There's a funny difference between the optics and the heat here. Light goes from A to B to C down the bus. Heat from C can make its way back to A.

<figure>
  <a href="images/self-heating.svg"><img src="images/self-heating.svg" loading="lazy" width="1438" height="878" style="width:100%;height:auto" alt="A change in temperature shifts the resonance relative to the laser. The circulating light changes, changing absorption and eventually the temperature again."></a>
  <figcaption>Start at the top with the temperature of ring \(k\). Hold the laser wavelength \(\lambda_L\) fixed and move the resonance \(\lambda_r\). The difference between the two is the detuning, \(\Delta\lambda\).</figcaption>
</figure>

One detail I left out of my drawing of the add-drop ring. A bit of light can scatter backwards, so there can be light going clockwise ($$u$$) and counterclockwise ($$v$$). I'll get to this in section 6. Of the power lost inside the ring, only a fraction $$\eta$$ gets absorbed. Average over the bits and add up the contributions from each wavelength $$\ell$$ to get $$P_\text{abs}$$.

On the left is the same RC equation again. Each $$x_m$$ is a temperature rise, with its own thermal resistance $$R_m$$ and time constant $$\tau_m$$. The dot means how quickly it's changing. Add the rises that make it to my ring to the base temperature and I'm back at the top of the drawing.

### What happens if I put another heater beside ring A?

This was one of the experiments we ran. Start with all eight rings tuned, heat up the chip locally beside A, then let it cool down again. Leave the controller running the entire time. The extra heater is separate from the eight tuning heaters. The controller has no say in what it does.

<figure class="viz" data-viz="heater-run" data-label="Simulated heater power, resonance detuning and optical modulation for the two rings nearest a cycling heat source">
  <div class="viz-stage"></div>
  <figcaption>One <a href="nearby-heater.csv">recorded simulation</a> with the thermal locking controller. Each point averages \(10\ \mu\text{s}\). A is closest to the extra heater. B is the next ring over. Detuning is the resonance wavelength minus the laser wavelength. The bottom graph is the difference in power between a one and a zero as a fraction of the input power.</figcaption>
</figure>

Look at B first. Around $$65\text{ ms}$$, its heater is putting out about $$6\text{ mW}$$, down from $$13.5\text{ mW}$$. You can barely tell anything happened to the data.

A is doing the exact same thing except it runs out of heater power to take away. At $$65.35\text{ ms}$$ it's putting out about $$0.005\text{ mW}$$. The resonance is now $$578\text{ pm}$$ away from the laser. For every milliwatt of input light, the difference between a one and a zero went from about $$237\ \mu\text{W}$$ to $$20\ \mu\text{W}$$.

What voltage should I apply to the resistor at this point? Even if I could make the voltage negative, $$P = V^2/R$$. I'd just start heating it up again.

By the end of the experiment all eight rings were locked. Had I only looked at the final state I would've missed this entirely.

### Did I couple too much light into the ring or too little?

One pretty big caveat. I don't have the exact geometry or material properties of Lightmatter's device. For example, on an earlier test chip, one of the measured dips was $$18\text{ dB}$$ deep. The simulation gave $$37\text{ dB}$$. That's the difference between letting through $$1.6\%$$ and $$0.02\%$$ of the light at resonance. Quite a bit off!

My first instinct would be to go back and adjust the coupling between the bus and the ring. Should I move them closer together or further apart?

Look at the expression we got for the power at resonance.

$$
T_\text{res} = \left(\frac{t-a}{1-ta}\right)^2
$$

Swap $$t$$ and $$a$$. You get the exact same answer. I could've coupled too much light into the ring, or too little, and I wouldn't be able to tell which from the depth of the dip alone. The electric field actually changes sign between the two cases. I lost that information when I squared it!

## Section 5 - how do I simulate a chip I've never seen?

Ok, what if I had the entire transmission spectrum? I could look at how wide the dip is, how the power changes as I move away from resonance, etc.

Going back to the geometric series in section 2, take the magnitude squared of the field this time without setting the phase to zero.

$$
T(\phi) = \frac{t^2+a^2-2ta\cos\phi}{1+t^2a^2-2ta\cos\phi}
$$

I can still swap them! I could take an arbitrarily large number of measurements, fit this curve perfectly, and still have the exact same problem. In this simple model, as long as some light makes it through, I could tell the two cases apart by comparing the phase at resonance to the phase of the light I put in.

### Where did the numbers come from?

I guess I should mention that I delegated quite a bit of the coding to Claude Code and Codex, including a lot of the work going through papers, presentations and patents to figure out what numbers to put into the model.

Some of these were given directly, e.g. the spacing between the lasers. For others there was a graph in a paper and the best we could do was estimate where a point was relative to the tick marks on the axes. What I found a bit trickier was figuring out what we could reasonably infer from those numbers.

### How big is the ring?

I know how long it takes light to go around once. Multiplying by the group velocity should give me the circumference.

$$
2\pi R = \frac{c}{n_g\Delta f}
$$

Using a group index of $$3.94$$ and the $$1.8\text{ THz}$$ from earlier, I get a radius of about $$6.73\ \mu\text{m}$$.

I think it's worth pointing out how many assumptions I just made to get a number I can give you to two decimal places. The $$1.8\text{ THz}$$ was a design target for a single wavelength test device presented in 2025. The eight ring transmitter was presented in 2026. There's no reason the rings have to be identical, so we kept separate models for the two devices. And where did I get $$3.94$$ from?

I had to assume what the cross section of the waveguide looked like to even figure out how fast light travelled through it.

## Section 6 - solving Maxwell's equations on a computer

Say I'm looking directly into the end of a waveguide. I know the refractive index at every point in front of me. How do I get the picture of the electric field from section 2?

One way I like to think about this is to take a picture of the field here, walk a bit down the waveguide, and take another picture. I'd like to find a wave where I can overlay the two pictures perfectly just by adjusting when I took the second one. The shape stays the same and the phase changes as it propagates. This is a **mode**.

Say the waveguide runs along the z axis. For simplicity let's just work with one component of the field and use the scalar wave equation.

$$
E(x,y,z,t) = F(x,y)e^{i(\beta z-\omega t)}
$$

Taking two derivatives with respect to z just multiplies the whole thing by $$-\beta^2$$. Same idea with time. Substituting into the wave equation from section 1 and cancelling the exponential,

$$
\frac{\partial^2 F}{\partial x^2}+
\frac{\partial^2 F}{\partial y^2}+
\frac{n^2\omega^2}{c^2}F=\beta^2 F
$$

### How do I turn a wave equation into a matrix?

There's actually a pretty nice way to interpret this if you've taken linear algebra.

Draw a grid over the picture and store the value of the field at every point in a really long vector. How do I take a derivative of a bunch of numbers? Take the slope between two adjacent points. To get the second derivative, take the difference between two adjacent slopes and divide by the spacing again.

$$
\frac{\partial^2 F}{\partial x^2}\approx
\frac{F_\text{left}-2F_\text{centre}+F_\text{right}}{(\Delta x)^2}
$$

Every term on the left hand side of the wave equation is now just a weighted sum of entries in my vector. So I can write the whole left hand side as a matrix multiplying the vector. And I'm asking for a vector where multiplying by this matrix gives me back the same vector scaled by some number.

It's an eigenvalue problem! The eigenvector gives me the picture I wanted and the square root of the eigenvalue gives me $$\beta$$, the phase change per unit length.

### From finite differences to finite elements

What I just described is **finite differences**. The mode solver in the project uses **finite elements**. Imagine covering the cross section with little triangles, approximating the field with simple functions within each triangle and piecing them together along the edges. This is especially nice since I can make the triangles really small near the edges of the silicon. The actual calculation keeps track of the different directions of the fields as well.

Do this for two slightly different frequencies. I now know how much $$\beta$$ changed for a given change in $$\omega$$, which gives me the group velocity from section 1.

$$
v_g \approx \frac{\Delta\omega}{\Delta\beta}
$$

There's a bit of a circular dependency in the calculation of the radius from earlier. Bending the waveguide changes the shape of the mode, so to get the group velocity in the ring I need to know the radius. The first estimate uses a straight waveguide. Then bend it to that radius, recalculate the group velocity and use that to get a better estimate of the radius.

### How much light makes it across the gap?

Something I kept seeing when going through the code was this exponential dependence on the gap between the ring and the bus. I understood why the field decayed exponentially outside the waveguide. But how did that translate into a percentage of light transferred?

Imagine two identical straight waveguides beside each other. There's a mode where the electric fields in the two waveguides point the same way, and another where they point opposite ways. Add equal amounts of both. In one waveguide they add up and in the other they cancel out. So I've managed to put all the light in one waveguide.

The two modes travel with slightly different phase velocities. Go far enough down the waveguides for one to get half a cycle ahead of the other. Where's all the light now?

It's in the other waveguide. If I kept going it'd come right back.

### How much does the gap matter?

The further apart the waveguides are, the less their fields overlap and the closer the two phase velocities get. For the ring I only have a very short distance over which the two waveguides are even close to each other before one of them curves away.

<figure class="viz" data-viz="coupler-gap" data-label="Calculated fraction of light transferred from a straight waveguide to a ring at fourteen different gaps">
  <div class="viz-stage"></div>
  <figcaption>One pass through the coupler at \(1310\text{ nm}\). These points were calculated from the overlap of the fields of a straight and a bent waveguide, assuming a width of \(400\text{ nm}\). The gap is measured edge to edge.</figcaption>
</figure>

Going from $$100$$ to $$200\text{ nm}$$ brings the power transferred down from $$30.3\%$$ to $$8.3\%$$. So even if I got the radius right, being off by a tenth of a micron here would give me a completely different ring.

Another way of checking the calculation was to simulate sending light down a waveguide in Meep. Use the spatial derivatives of the electric field to update the magnetic field, then use the magnetic field to update the electric field, alternating between the two in little time steps. This is called **finite difference time domain** (FDTD). You can put a monitor at the end of each waveguide and see how much power comes out. The comparison in the project used a simplified 2D geometry.

### What if the walls aren't perfectly smooth?

So far I could've drawn an arrow on the ring indicating which way the light was travelling. Even when I added a second waveguide to measure the light coming out of the drop port, I still only needed one arrow.

A small imperfection in the side of the waveguide can scatter some light back the way it came. This light can also go around the ring, build up constructively, couple back out into the bus and go all the way back towards the laser.

With two waveguides I now have four ends I can get light out of. For each input the model solves for both circulating fields together, then figures out the field coming out of each of the four **ports**.

<figure>
  <a href="images/backscattering.svg"><img src="images/backscattering.svg" loading="lazy" width="1236" height="1017" style="width:32rem;height:auto" alt="Two scatterers on opposite sides of an add-drop ring mix the clockwise and counterclockwise waves. The two couplers connect the ring to the bus and monitor."></a>
  <figcaption>Pick the little dot labelled \(\mathbf{x}\) and keep track of both fields there. \(D\) takes me a quarter of the way around the ring. At each diamond, \(S\), some light scatters backwards. So half a lap is \(H = DSD\).</figcaption>
</figure>

Read $$M = C_1 H C_2 H$$ from right to left. Half a lap, the bottom coupler, another half lap, the top coupler. I'm back at the dot. I still have to add in the new light from the laser, $$\mathbf{d}$$. So I'm solving $$\mathbf{x} = M\mathbf{x} + \mathbf{d}$$. It's the same geometric series from section 2, except now I have two numbers to keep track of and a matrix telling me what happens to them in one lap.

### Why would one dip split into two?

One thing I got wrong initially was that if I saw a resonance split into two dips, I thought one was for the light going clockwise and the other was for the light going counterclockwise.

Why would going around a circle backwards change the distance I travelled?

It's actually very similar to the two straight waveguides. Say there's one imperfection. I can add the two waves so there's always a node at the imperfection, or so the field oscillates the most there. Changing the refractive index in that tiny region affects one of these standing waves a lot more than the other. They now resonate at slightly different frequencies. Both have light going in *both* directions.

If the separation is small compared to the width of the dip I might still only see one dip. I spent quite a bit of time trying to understand why we'd gone through all the trouble of modelling backscattering just to turn it off by default. I don't actually know how much light gets scattered backwards in these rings. What I can do now is vary it and see at what point it makes a difference.

## Section 7 - how does heat travel through a chip?

One of the things I was confused about going through the thermal model was why the power absorbed by ring A showed up in the calculation for ring B's waveguide.

Say I turn on A's heater and B heats up by $$2^\circ\text{C}$$. I turn it off, let everything cool, then turn on B's heater and B heats up by $$10^\circ\text{C}$$. If I turn both of them on, am I actually allowed to just add the two numbers together?

I would've thought I'd have to simulate the temperature of each little section of silicon, figure out how much heat flowed into the next section, etc. Especially since by turning on B's heater I've changed how hot the silicon in between A and B is. Surely I've changed how much heat flows from A to B?

### Start with a little piece of silicon

Take a slab of length $$L$$ and cross sectional area $$A$$. Hold one end at a higher temperature than the other. If I put two of these slabs side by side I can transfer twice as much heat per second. If I put them end to end, the same temperature drop is now spread over twice the distance.

For a uniform slab in steady state the power flowing from the hot end to the cold end is

$$
P = kA\frac{T_\text{hot}-T_\text{cold}}{L}
$$

This is **Fourier's law**. The thermal conductivity $$k$$ tells me how good the material is at conducting heat. So the thermal resistance from section 4 is actually just $$L/(kA)$$.

### The heat equation

Now cut a little cube out of the slab, mentally. How much hotter does it get in the next second? Add up the power entering through all six faces, subtract whatever leaves and add whatever power is generated inside the cube itself. Divide by the heat capacity of the cube.

Taking the same idea down to an infinitesimally small volume gives us the **heat equation**.

$$
\rho c_p\frac{\partial T}{\partial t} =
\nabla\cdot(k\nabla T)+q
$$

$$\rho c_p$$ is the heat capacity per unit volume. $$q$$ is the power generated per unit volume. That middle term is just the net power coming in through the faces per unit volume. E.g. if the same amount of heat enters the left face as leaves the right face and nothing else happens, the temperature doesn't change. There can be quite a bit of heat travelling through something sitting at a constant temperature.

<figure>
  <img src="thermal-fem.png" loading="lazy" width="3200" height="2000" style="height:auto" alt="A simulated temperature map through the oxide below the rings. Heating the fourth ring warms the silicon under the neighbouring rings as well.">
  <figcaption>One of the 3D finite element simulations of the bank. Only the fourth heater is on, at \(1\text{ mW}\). The hottest point is \(7.28^\circ\text{C}\) above the bottom of the substrate. The colour scale is logarithmic. This is the temperature distribution after everything has settled.</figcaption>
</figure>

So we did actually divide up the chip. There are $$634{,}996$$ little tetrahedra in this simulation.

### Can I get away with just adding the temperatures?

Go back to the two heaters. Say at some point in between the rings, heater A alone makes the left side of my cube $$3^\circ\text{C}$$ hotter and the right side $$2^\circ\text{C}$$ hotter. Heater B alone does the exact opposite.

With both on, each side is $$5^\circ\text{C}$$ hotter. The extra heat flowing across the cube is zero. Which is exactly what I'd get by adding the two heat flows, one positive and one negative.

As long as I keep the material properties constant, every term in the heat equation behaves this way. If I know the temperature *rise* everywhere due to each heater individually, I can add the two solutions and they'll still satisfy the equation. This is **superposition**.

It gets even nicer. I don't really care how hot that particular cube is. What I care about is how much the refractive index changed along B's waveguide. So I can keep track of how much B warms up over time when I apply a milliwatt at A and throw away most of the other information.

And it doesn't matter whether the heat came from a resistor or from light getting absorbed. They're just deposited in slightly different places. That's why I needed A's absorbed power to calculate B's temperature.

### How much of the heat has made it over yet?

Say I pour myself a cup of coffee, leave it on my desk and come back the next morning. Knowing it's now at room temperature tells me basically nothing about how hot it was 10 minutes after I poured it.

I had the same problem with the picture above. Even if I knew exactly how far B's resonance eventually shifted, how would I know how far it shifted in the first microsecond?

For the single RC circuit from section 4, hold the power constant. Call the final temperature $$T_f$$. The hotter I am relative to $$T_f$$, the faster I cool.

$$
\frac{d(T-T_f)}{dt}=-\frac{T-T_f}{RC}
$$

So after some time $$\Delta t$$,

$$
T_\text{new} = T_f + (T_\text{old}-T_f)e^{-\Delta t/RC}
$$

I spent a surprisingly long time on the weights in this equation. Say after a microsecond I have $$80\%$$ of the original temperature difference left. Rearrange the equation and I'm taking $$80\%$$ of the old temperature and $$20\%$$ of the final temperature. If the power ramps up during that microsecond, the model splits the second weight between the power at the beginning and end. Why do those two weights have to add up to $$20\%$$? Well what if I gave it the exact same power at both ends?

<figure class="viz" data-viz="thermal-memory" data-label="Two thermal responses with the same final temperature rise and different rates of heating and cooling">
  <div class="viz-stage"></div>
  <figcaption>Turn a heater on, then off. Both of these examples would eventually warm up by \(10^\circ\text{C}\) if I left the heater on. Try leaving it on for only a microsecond. I've picked the time constants just to illustrate the difference.</figcaption>
</figure>

### Why do I need more than one time constant?

In the chip there's heat spreading locally around the waveguide, through the oxide, down into the substrate and out through the package. A single exponential does a pretty poor job of describing all of this. The idea was to approximate each response with a sum of exponentials. Now I only need to remember a few numbers from the previous time step.

<figure>
  <a href="images/thermal-path.svg"><img src="images/thermal-path.svg" loading="lazy" width="1392" height="981" style="width:100%;height:auto" alt="One thermal RC cell above four cells in series, each representing a different time scale in the response to the same heat source."></a>
  <figcaption>Say I put in \(P\) watts. Each \(x\) is the temperature difference across one cell. Add them up and I get \(T_j - T_\text{base}\). Each cell has its own time constant \(\tau = RC\).</figcaption>
</figure>

What's a bit weird about this drawing is that the exact same current goes through all four cells. How does the package already know I turned on the heater? I just took a sum of exponentials and drew a circuit that gives me that sum. The labels under the cells are there to give some intuition for the different time scales. I wouldn't put a thermometer at the boundary between two layers and expect to read the voltage at the corresponding point in this circuit.

### Can I get away with simulating just one ring?

Which brings me to a question I had to go back and ask after going through all of this. Which of these calculations was I actually running?

One shortcut was to simulate a single ring and ask how hot the material got $$50\ \mu\text{m}$$ away, where the next ring would be. But there's a pretty obvious difference between doing this and actually putting another ring there, along with its heater, electrical contacts, etc.

In the 3D simulation with all eight rings, a milliwatt at A eventually warmed B by about $$0.021^\circ\text{C}$$. The single ring calculation gave $$0.024^\circ\text{C}$$ at the same distance. Across the pairs we checked, the largest difference during heating was $$13.89\%$$ of the corresponding final rise from the single ring calculation. We'd set a limit of $$10\%$$.

I'm still allowed to add temperature rises. The problem is I changed the chip I was calculating them on! Even the way it was divided up into little pieces changed.

So the default simulator still uses estimates for how quickly heat spreads based on measurements on other chips. How fast the ring beside mine actually heats up is one of the things I'd most like to measure.

## Section 8 - can the same heater setting give me two different temperatures?

I left out something pretty important when I was adding up the temperature changes. I conveniently knew how much power each ring was absorbing.

Say I'm slowly increasing the voltage on a heater. As the ring gets hotter the resistance of the heater goes up. Does that cause it to generate more or less heat?

I actually got this backwards. I was thinking $$P=I^2R$$. But what am I holding constant? I'm supplying a voltage, so the current goes down and $$P=V^2/R$$ goes down as well.

Now shine a laser into the ring. As I heat it up and the resonance gets closer to the laser, the additional power absorbed from the light can more than make up for both the decrease in heater power and the extra heat escaping into the surroundings.

### Three temperatures, two stable ones

<figure class="viz" data-viz="ring-equilibria" data-label="Ring temperature versus heater setting with two stable branches and an unstable middle branch">
  <div class="viz-stage"></div>
  <figcaption>From a <a href="ring-equilibria.csv">simulation of ring A</a> with only one laser on and about \(2.51\text{ mW}\) reaching the ring. The horizontal axis is the number sent to the circuit that sets the heater voltage. Each point on the curve is a temperature where the power going in balances the power going out. The dotted part is unstable.</figcaption>
</figure>

Leave the slider at $$35{,}000$$. There are actually *three* answers. About $$121$$, $$131$$ and $$135^\circ\text{C}$$.

Say I somehow managed to get the ring to sit at $$131^\circ\text{C}$$ and heated it up a tiny bit. The extra light absorbed heats it up even more. Cool it down a tiny bit and the reverse happens. I'd have a pretty hard time getting it to stay there.

At the other two temperatures, heating it up a bit causes it to lose more power than it gains, bringing it right back. So there are two stable temperatures. This is **thermal bistability**.

Start on the left and slowly drag the slider to the right, following the bottom curve. At around $$36{,}080$$ I run out of curve and have to jump up to the hotter temperature. Now go backwards. I can go all the way down to around $$33{,}460$$ before I have to jump back down.

In the simulated sweep, going up through roughly $$35{,}000$$ I got $$1.36\ \mu\text{W}$$ out of the drop port. Coming back down through practically the exact same setting I got $$27.8\ \mu\text{W}$$!

### What time is it when I'm on my tenth guess?

I got myself quite confused going through the self heating calculation.

Say it's been $$5\ \mu\text{s}$$ and I'm trying to figure out how hot the ring will be at $$6\ \mu\text{s}$$. I guess a temperature, calculate how much power the ring absorbs at that temperature, use the thermal model to get a new temperature and repeat.

When I do this the second time, am I starting from the temperature I just calculated?

For figuring out how much light gets absorbed, yes. For figuring out how much the ring heats up over that microsecond, I have to go all the way back to the state at $$5\ \mu\text{s}$$. Every single guess is for $$6\ \mu\text{s}$$.

If I actually wanted to take ten smaller time steps, I'd have to calculate the temperature at $$5.1\ \mu\text{s}$$, save it, start from there to get to $$5.2\ \mu\text{s}$$, etc. And I might have to make ten guesses at each of those!

### Why can't I just use Newton's method?

Here's a small example I found really helpful. Start at $$300\text{ K}$$. Say over one time step, every milliwatt of absorbed power raises the temperature by one degree. Ignore the heater. Let $$x$$ be the number of degrees the temperature rises and make up a simple absorption peak centred one degree away.

$$
P_\text{absorbed}(x)=\frac{1.8}{1+(x-1)^2}\text{ mW}
$$

At $$x=0$$ I absorb $$0.9\text{ mW}$$. The slope is $$0.9\text{ mW}$$ per degree. Newton's method basically asks what would happen if the curve kept going at that slope.

$$
\begin{aligned}
x &= 0.9+0.9x \\
x &= 9
\end{aligned}
$$

So my next guess is $$309\text{ K}$$. But the most light I can possibly absorb is $$1.8\text{ mW}$$. How did I get to $$309\text{ K}$$?

The two lines I just intersected were almost parallel. The actual absorption curve has already peaked and started coming back down by the time I get to $$302\text{ K}$$. Solving with the curve gives about $$301.47\text{ K}$$.

This gives me a really cheap way of ruling out a bunch of answers before I even start. I know how much light entered the ring. Even if I converted all of it into heat, there's only so hot I can get in one time step.

The solver bounds the search using the available power, limits how far a guess can move and can fall back to narrowing an interval around a solution. The last part I was hung up on was what happens if Newton's method works perfectly and finds me the *other* stable temperature. In the graph above I could be off by $$14^\circ\text{C}$$ and have an error of zero in my power balance. This is why I care about where the ring was a microsecond ago and how far it could've physically moved since then.

## Section 9 - what happens in between two bits?

Take these two sequences and repeat them indefinitely.

$$
\begin{aligned}
&01010101 \\
&00001111
\end{aligned}
$$

As far as my calculation in section 4 is concerned these are the exact same thing. Half the bits are ones. Half the bits are zeroes.

How many times did I have to charge and discharge the PN junction?

In the first one I changed the voltage eight times, including going back to the beginning. In the second I only changed it twice.

### Why does sending data heat up the chip?

Go back to the depletion region. I have charges on either side separated by a region with very few mobile carriers. I've basically made a capacitor. And the wider the depletion region gets, the smaller the capacitance gets.

For now just assume the capacitance is constant. Say I charge the capacitor from $$0$$ to $$V$$ through a resistor. I moved $$CV$$ coulombs of charge through a voltage of $$V$$, so the battery supplied $$CV^2$$ joules. How much energy is in the capacitor?

$$
E=\int_0^{CV}\frac{q}{C}dq=\frac{1}{2}CV^2
$$

Where'd the other half go? I dissipated it in the resistor. And when I discharge the capacitor through the resistor I lose the remaining half as well.

So assuming it has time to fully charge and discharge, the first pattern generates four times as much switching heat as the second one. This is why the simulator takes in both the fraction of ones and how often the bits change.

### Does the ring have time to settle?

At $$50\text{ Gb/s}$$ I've given myself $$20\text{ ps}$$ to do all of this. Does the voltage even get to where I want it to?

<figure class="viz" data-viz="bit-patterns" data-label="Junction voltage and transmitted optical power during two repeating eight-bit patterns">
  <div class="viz-stage"></div>
  <figcaption>Switch between the two patterns. The dotted lines are where the voltage and power would settle if I left each bit on indefinitely. This <a href="waveforms.json">simulation</a> is for one ring at a fixed temperature with \(1\text{ mW}\) of input light. The driver swings between \(0.4\) and \(1.7\text{ V}\) with an \(8\text{ ps}\) rise time.</figcaption>
</figure>

Look at the first one in the sequence of four ones. Why does the optical power go *above* where it eventually settles?

Think back to how we got the dip in the first place. I'm adding the light coming straight down the bus to the light coming back out of the ring. When I change the voltage, there's still light in the ring from the previous bit. I've changed how much phase it'll pick up on its next lap. It'll take a few laps for the field coming out of the ring to settle into its new relationship with the field in the bus. In the meantime they can interfere a little less destructively than they eventually will.

There's another effect here I hadn't really considered. Removing free carriers changes how much light is absorbed as well. If I lose less light each lap, all else being equal, light stays in the ring longer. So by changing the voltage I can change how long the ring remembers the previous bit.

### How far off was my estimate of the heat?

Here's a comparison using the waveform model for this post. Using the two settled levels I'd get $$242.1\ \mu\text{W}$$ out of the bus on average for both patterns. Following the voltage and the optical field through each bit gives $$248.3\ \mu\text{W}$$ for the alternating bits and $$243.8\ \mu\text{W}$$ for the groups of four.

But I was originally doing this to figure out how hot the ring got, so I should really be looking at the *absorbed* power. The estimate was $$628.5\ \mu\text{W}$$. The two simulations gave $$622.9$$ and $$627.0\ \mu\text{W}$$ respectively. Less than a percent off in both cases!

I quite like that the pattern that generated more switching heat actually heated the ring a bit *less* through absorption. I'd have missed both effects if all I knew was the fraction of ones.

Now say I'm on the other end of the fibre trying to read the bit. I couldn't care less that I got the average right if I can't tell the difference between a one and a zero when I sample it.

### How do I look at a bunch of bits at once?

Take a long sequence of bits, cut it into little pieces two bits long, and overlay them. This is called an **eye diagram**.

<figure class="viz" data-viz="ring-eye" data-label="Two bit periods of optical power overlaid for 127 different starting bits, with adjustable illustrative noise">
  <div class="viz-stage"></div>
  <figcaption>Same ring, this time with a <a href="waveforms.json">pseudo-random sequence</a> that repeats after 127 bits. Each trace starts half a bit before a bit boundary. I've added adjustable Gaussian noise to the plotted power to illustrate what it does to the opening. It's an example, the noise level here is arbitrary.</figcaption>
</figure>

Even with the noise all the way down, why are there multiple paths going from a zero to a one? A zero following several zeroes and a zero following a one don't necessarily leave the ring in the same state.

Pick a time to read the bit and draw a vertical line. How much room do I have between the lowest one and the highest zero? Now increase the noise. Even if I picked the perfect time to read it, at some point I'd start making mistakes. And if my clock was slightly off I'd have even less room to work with.

## Section 10 - putting it all together

I think the easiest way to explain how the simulator works is to pause it and try to advance it by one microsecond.

<figure>
  <a href="images/ring-bank.svg"><img src="images/ring-bank.svg" loading="lazy" width="3264" height="1285" style="width:100%;height:auto" alt="Eight rings share a bus. Ring D is enlarged to show the data driver, heater, monitor photodiode, two directions of circulation and heat flowing through the common chip."></a>
  <figcaption>I've blown up D so I could fit everything on it. All eight rings have the same connections. The laser bank on the left puts all the wavelengths on the same bus (WDM). The receiver is on the right.</figcaption>
</figure>

There are two completely different reasons I'd apply a voltage to D. To send a bit, the driver puts one of two voltages across the PN junction. Say I send ten ones in a row. The voltage stays high the entire time. That's what NRZ (non-return-to-zero) means.

To tune the ring, the digital to analog converter (DAC) takes a number from the controller and sets the heater voltage. All eight heaters draw from the same supply. Going the other way, the monitor photodiode (PD) produces a current and the analog to digital converter (ADC) turns the measurement back into a number.

CW and CCW are the two directions light can go around the ring. The two backscatterers are the diamonds from section 6. Down at the bottom is the piece of silicon all eight rings share. The aggressor heaters are the extra heaters from the experiment in section 4. I can read the temperature at the die sensor, but what I actually want to know is how hot the waveguide in D is.

Say I just changed the voltage on A's heater. I know how hot all eight rings were a microsecond ago. I can figure out what the laser is doing, how much power the heater is putting out, how much heat is left over from earlier, etc. Now I want to do the calculation from section 8 for A.

What am I going to do about the heat coming from B? I haven't even figured out how much light makes it past A yet.

### How many times do I have to go through all eight rings?

For now use how much light B absorbed in the *previous* microsecond. Do the same for C through H. I can now solve for A's temperature and how much light it absorbs together. Pass whatever light makes it through A on to B and do the same thing all the way down the bus.

I was confused as to why I'd ever need to go through the rings a second time. Didn't B already get the updated light from A?

It did. But when I calculated A's temperature I was still using an old value for the heat coming from B. And even for B, the light arriving down the bus and the heat arriving through the silicon are two separate inputs. I can go through the bank again with better estimates for the heat, starting from the same point in time.

<figure>
  <a href="images/solving-the-bank.svg"><img src="images/solving-the-bank.svg" loading="lazy" width="1930" height="966" style="width:100%;height:auto" alt="Two calculations of the same time step. Light propagates from A to H in both. The second calculation uses the absorbed powers estimated in the first to update the heating of ring D."></a>
  <figcaption>Follow D down the page. \(P_\text{in}\) is the light reaching each ring and \(P_\text{abs}\) is how much of it gets absorbed. The orange lines show which estimates I'm using for the heat coming from the other seven rings.</figcaption>
</figure>

The $$h > 1$$ in the drawing is for when I let the simulator take several clock ticks in one step. Say I take a step from $$5$$ to $$9\ \mu\text{s}$$. Both $$T_D^{(1)}$$ and $$T_D^{(2)}$$ are estimates of D's temperature at $$9\ \mu\text{s}$$. The first one gives me a better guess for the second. I haven't advanced the clock to $$13\ \mu\text{s}$$.

The default simulation does one pass. How much error does that introduce? One way of checking is to take smaller time steps and see if I get the same result. I'll come back to this.

### What can I actually measure?

I can look at a ring in the 3D viewer and see how far its resonance is from the laser. It'd be pretty convenient if I could do this on the actual chip.

What I have at the drop port is a photodiode. Say it produces $$0.8\text{ A}$$ per watt and I'm dropping $$10\ \mu\text{W}$$. That's $$8\ \mu\text{A}$$. Let that current charge a capacitor for $$2\ \mu\text{s}$$ and I've collected $$16\text{ pC}$$ of charge. I can measure the voltage on the capacitor and convert that into a number.

I've also just averaged over $$100{,}000$$ bits. This photodiode has a very different job from the one on the receiving end of the fibre.

There's a small current even in the dark, noise in how much charge I collect and only so many distinct voltages the analog to digital converter can distinguish. And say the number goes down. Did the ring move away from resonance? Did the laser get dimmer? Did another ring further up the bus start taking some of my light?

Even how I generate the laser fluctuations matters. Say I know the distribution of the laser frequency after $$100$$ seconds and after $$101$$ seconds. Why can't I just sample from each of those distributions? If the laser's been slowly drifting upwards for $$100$$ seconds, the next second's worth of drift starts from wherever I ended up. I could get both distributions perfectly right and have the laser jumping all over the place.

### How old is the measurement?

In one setup the monitor collects charge for $$2\ \mu\text{s}$$ and takes another $$2\ \mu\text{s}$$ to deliver the reading. The controller runs every $$10\ \mu\text{s}$$. If I miss a reading by a microsecond I have to wait until the next time I run to use it. There's a delay in applying the new heater voltage as well.

I ended up wanting two views of the exact same experiment. What information did I have available when I decided to change the voltage? And what was actually happening on the chip at the time? I can record both, so I can go back and replay it.

### What if I manufactured the exact same design again?

Say the layer of silicon came out slightly thicker than expected. It'd be pretty weird if the silicon in the ring right beside mine was just as likely to have come out thinner. They're tens of microns away from each other on the same chip.

So some of the variation is shared across a chip and some of it is local to each ring. I can draw a set of values, build all eight rings with those values, run the experiment, then do the whole thing again. This is a **Monte Carlo simulation**.

<figure class="viz" data-viz="sampled-banks" data-label="Optical modulation of the first ring on eight simulated chips before and after a two millisecond interruption">
  <div class="viz-stage"></div>
  <figcaption>In this <a href="sampled-banks.csv">experiment</a> the voltage swing sending data on A goes to zero at \(6\text{ ms}\) and comes back at \(8\text{ ms}\). Each line is ring A on a different simulated chip. I'm plotting the difference between the optical powers for a one and a zero divided by the input power, averaged over \(100\ \mu\text{s}\).</figcaption>
</figure>

### Did turning off the data cause the failure?

Five of the eight chips finished with all eight rings locked. It's tempting to conclude the other three had trouble recovering from the interruption.

Look at the eighth chip. Before I even turned the data off, the difference between a one and a zero on A was already about $$1\%$$ of the input power. Look at the fourth one. It was actually doing considerably better *after* the interruption.

What I'd want to do next is take the exact same eight chips, with the same noise and fabrication errors and run the whole experiment again without ever turning the data off. This is one of the reasons for keeping the description of the device, what I do to it during an experiment and the algorithm setting the heater voltages separate.

### Running the same experiment in parallel

Computationally it's a lot easier to simulate A on two different chips at the same time than A and B on the same chip. So that's how the work gets split up between CPU threads. There's a Python implementation I can step through and a version compiled with Numba for running a bunch of these experiments.

### Do Verilog and Python ask for the same voltage?

There's another fairly useful thing you can do once you've recorded exactly what was measured. Feed the same sequence of readings into a Verilog simulation of the arithmetic that updates the heater settings. I can check, down to the last bit, whether it asks for the same voltage as the fixed precision calculation in Python.

## Section 12 - how wrong is my simulation?

At some point I wanted to be able to open up LTspice and actually see the resistors and capacitors. I have a much easier time convincing myself that a capacitor is discharging through a resistor than I do looking at a bunch of weights being multiplied by temperatures in Python.

One nice side effect of having a second implementation in LTspice is I can give both simulators the exact same problem.

### What happens if I take smaller time steps?

Say I suddenly lose $$0.5\text{ dB}$$ of light at the input to the chip. Less light gets absorbed, the ring cools down and the resonance moves. Where's the resonance one microsecond later?

With a time step of one microsecond, the two answers differed by $$0.85\text{ pm}$$. Take ten steps of $$0.1\ \mu\text{s}$$ to get to the exact same point in time and the difference drops to $$0.08\text{ pm}$$. That's a check on the combined effect of the approximations within a step. I can't tell how much of that difference came from only going through the bank once. One of the thermal time constants in this model is only $$0.4\ \mu\text{s}$$. Quite a bit can happen within one step.

I can do something similar with the waveguide. Make the triangles smaller and see if the refractive index of the mode changes. Or shine a milliwatt into a ring, add up what comes out of all four ports and what's lost inside the ring and make sure I get a milliwatt back once everything settles.

But I could get perfect agreement between LTspice and Python with the wrong thermal resistance in both.

### What happened when we compared it to the measurements?

Say I know the cold resonance of a ring is $$7.6\text{ nm}$$ away from the laser. I adjust the model until it gives me $$7.6\text{ nm}$$. How impressed should I be when I run the simulation again and get $$7.6\text{ nm}$$?

There's also a slightly annoying problem with fitting a bunch of parameters at once. If my heater is too weak and I overestimate how much the refractive index changes with temperature, I could still get the right wavelength shift per volt. Then I go and fix the heater model and all of a sudden my simulation gets worse. The optical and heater equations have both changed since an earlier fit, so we stopped using that fitted version by default.

These are a few of the measurements that were kept aside to compare against afterwards.

| Test | Chip | Model |
| --- | ---: | ---: |
| Depth of the dip at 1.4 V on the heater (2025) | 18 dB | 37 dB |
| Modulation bandwidth at 2 V reverse bias (2025) | 35.4 GHz | 45.6 GHz |
| Bandwidth at 2 V divided by bandwidth at 1 V (2025) | 1.09 | 1.04 |
| Variation in modulation over temperature and voltage (2026) | 0.9 dB | 3.23 dB |

Of the eight comparisons, one was within the error we'd allowed for it.

Funnily enough it was the ratio of the two bandwidths. I could tell you roughly how much faster the ring would get if I went from $$1$$ to $$2\text{ V}$$ and be off by over $$10\text{ GHz}$$ on how fast it was in the first place. I'd be pretty hesitant to use the eye diagram above to tell you how many errors you'd get sending data through the actual device.

### If I had access to the chip

I think the first experiment I'd want to do is actually a pretty simple one. Leave all the other heater settings alone, put a known amount of additional power into A's heater and measure how far the resonances of A and B move over time. I'd want the light I'm using to measure this to be weak enough that I'm barely heating the rings with it.

Say B eventually shifts by exactly the amount I predicted. How far did it move in the first microsecond? What about by the time I got my first reading back from the photodiode? I'd also want to see what happens when I turn the heater off.

Then I'd repeat the exact same experiment with more light.

I've spent quite a bit of this post going from how hot a piece of silicon is to figuring out what wavelength of light will fit inside a circle. What I think is pretty cool is that I can now do the whole thing backwards. Once I know how much the resonance shifts per degree, the ring itself is a thermometer. I just have to be careful how much I heat up my thermometer by reading it!

## What's next?

One thing I'd like to try is to see how much I can figure out about the chip just by heating up one ring at a time. E.g. if I know how B responds when I turn on A's heater, and how it responds when I turn on C's heater, can I predict what happens to B when I turn both on and start sending data?

The question I keep coming back to though is why stop at 8 wavelengths going in one direction? Why not 16 or 32? And say I wanted 64, what would I gain by splitting them up into 4 banks of 16 as opposed to putting all 64 rings on the same waveguide?

I guess I'd like to be able to convince myself I can predict what happens to B first.

*to be continued :)*
