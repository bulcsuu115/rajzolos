

const LEVELS = [


    {
        id: 1,
        name: "Gurulj balra!",
        objective: "Juttasd el a sárga golyót a bal oldali falhoz!",
        hint: "Rajzolj egy lejtőt a labda mögé, vagy lökd meg egy formával!",
        starTime: [6, 12],
        starInk: [75, 45],
        create: function (B, W, H) {
            const bodies = [];


            bodies.push(B.rectangle(W / 2, H - 10, W, 20, { isStatic: true, label: 'floor' }));
            bodies.push(B.rectangle(5, H / 2, 10, H, { isStatic: true, label: 'wall' }));
            bodies.push(B.rectangle(W - 5, H / 2, 10, H, { isStatic: true, label: 'wall' }));


            bodies.push(B.rectangle(600, 220, 250, 16, { isStatic: true, label: 'platform' }));


            const ball = B.circle(620, 170, 18, {
                restitution: 0.4, friction: 0.1, density: 0.0003, label: 'ball',
                render: { type: 'ball' }
            });
            bodies.push(ball);

            return {
                bodies, ball, winType: 'left_wall',
                checkWin: function () {

                    return ball.position.x < 32;
                }
            };
        }
    },


    {
        id: 2,
        name: "Szabadulás",
        objective: "Juttasd ki a sárga golyót a pohárból a földre!",
        hint: "Rajzolj egy kampót vagy egy nehéz kart, ami felborítja a poharat!",
        starTime: [10, 20],
        starInk: [70, 40],
        create: function (B, W, H) {
            const bodies = [];


            bodies.push(B.rectangle(W / 2, H - 10, W, 20, { isStatic: true, label: 'floor' }));
            bodies.push(B.rectangle(5, H / 2, 10, H, { isStatic: true, label: 'wall' }));
            bodies.push(B.rectangle(W - 5, H / 2, 10, H, { isStatic: true, label: 'wall' }));


            const bottom = B.rectangle(400, 360, 110, 16, { isStatic: true, label: 'platform' });
            const leftWall = B.rectangle(350, 310, 16, 100, { isStatic: true, label: 'platform' });
            const rightWall = B.rectangle(450, 310, 16, 100, { isStatic: true, label: 'platform' });
            bodies.push(bottom, leftWall, rightWall);


            const ball = B.circle(400, 310, 18, {
                restitution: 0.4, friction: 0.1, density: 0.0003, label: 'ball',
                render: { type: 'ball' }
            });
            bodies.push(ball);

            return {
                bodies, ball, winType: 'out_of_cup',
                checkWin: function () {
                    return ball.position.y > H - 50;
                }
            };
        }
    },


    {
        id: 3,
        name: "Borítsd fel!",
        objective: "Döntsd fel a poharat teljesen fejjel lefelé!",
        hint: "Ejtőzz rá egy nehéz tárgyat a pohár egyik szélére!",
        starTime: [8, 15],
        starInk: [70, 40],
        create: function (B, W, H) {
            const bodies = [];


            bodies.push(B.rectangle(W / 2, H - 10, W, 20, { isStatic: true, label: 'floor' }));
            bodies.push(B.rectangle(5, H / 2, 10, H, { isStatic: true, label: 'wall' }));
            bodies.push(B.rectangle(W - 5, H / 2, 10, H, { isStatic: true, label: 'wall' }));


            bodies.push(B.rectangle(400, 380, 200, 16, { isStatic: true, label: 'platform' }));


            const pLeft = B.rectangle(365, 290, 12, 90);
            const pRight = B.rectangle(435, 290, 12, 90);
            const pBottom = B.rectangle(400, 340, 70, 12);

            const cup = Matter.Body.create({
                parts: [pLeft, pRight, pBottom],
                friction: 0.1,
                restitution: 0.1,
                density: 0.0008,
                label: 'cup'
            });
            bodies.push(cup);

            return {
                bodies, winType: 'tip_cup',
                checkWin: function () {

                    const angle = Math.abs(cup.angle % (Math.PI * 2));
                    return angle > 2.4 && angle < 3.9;
                }
            };
        }
    },


    {
        id: 4,
        name: "Célbavétel",
        objective: "Tegyél egy rajzolt tárgyat a pohárba!",
        hint: "A pohár feletti tető miatt nem ejthetsz közvetlenül bele. Rajzolj egy golyót a bal oldali lejtő tetejére, ami legurulva becsúszik a pohárba!",
        starTime: [8, 15],
        starInk: [75, 45],
        create: function (B, W, H) {
            const bodies = [];

            bodies.push(B.rectangle(W / 2, H - 10, W, 20, { isStatic: true, label: 'floor' }));
            bodies.push(B.rectangle(5, H / 2, 10, H, { isStatic: true, label: 'wall' }));
            bodies.push(B.rectangle(W - 5, H / 2, 10, H, { isStatic: true, label: 'wall' }));


            bodies.push(B.rectangle(200, 320, 320, 16, {
                isStatic: true,
                label: 'platform',
                angle: 0.4
            }));


            bodies.push(B.rectangle(560, H - 180, 180, 20, {
                isStatic: true,
                label: 'platform'
            }));


            const bottom = B.rectangle(560, H - 30, 80, 16, { isStatic: true, isSensor: false, render: { type: 'goal' } });
            const leftWall = B.rectangle(516, H - 65, 12, 80, { isStatic: true, render: { type: 'goal' } });
            const rightWall = B.rectangle(604, H - 65, 12, 80, { isStatic: true, render: { type: 'goal' } });
            bodies.push(bottom, leftWall, rightWall);

            return {
                bodies, winType: 'put_inside',
                noDrawZones: [
                    { x: 470, y: H - 180, w: 180, h: 170 }
                ],
                checkWin: function () {
                    const drawn = Matter.Composite.allBodies(game.engine.world).filter(b => b.label === 'drawn');
                    return drawn.some(b => {

                        const inCupX = b.position.x > 522 && b.position.x < 598;
                        const inCupY = b.position.y > H - 80 && b.position.y < H - 20;
                        const slowEnough = Math.abs(b.velocity.y) < 0.1 && Math.abs(b.velocity.x) < 0.1;
                        return inCupX && inCupY && slowEnough;
                    });
                }
            };
        }
    },


    {
        id: 5,
        name: "Válaszd szét!",
        objective: "Válaszd szét a sárga és az ibolya golyót egymástól távolra!",
        hint: "Rajzolj egy éket közvetlenül a két golyó közé, hogy szétlökje őket!",
        starTime: [8, 16],
        starInk: [70, 40],
        create: function (B, W, H) {
            const bodies = [];

            bodies.push(B.rectangle(W / 2, H - 10, W, 20, { isStatic: true, label: 'floor' }));
            bodies.push(B.rectangle(5, H / 2, 10, H, { isStatic: true, label: 'wall' }));
            bodies.push(B.rectangle(W - 5, H / 2, 10, H, { isStatic: true, label: 'wall' }));


            bodies.push(B.rectangle(300, H - 60, 160, 20, { isStatic: true, label: 'platform', angle: 0.2 }));
            bodies.push(B.rectangle(500, H - 60, 160, 20, { isStatic: true, label: 'platform', angle: -0.2 }));
            bodies.push(B.rectangle(400, H - 35, 100, 20, { isStatic: true, label: 'floor' }));


            const ball1 = B.circle(380, H - 60, 18, {
                restitution: 0.5, friction: 0.1, density: 0.0003, label: 'ball',
                render: { type: 'ball' }
            });

            const ball2 = B.circle(420, H - 60, 18, {
                restitution: 0.5, friction: 0.1, density: 0.0003, label: 'ball2',
                render: { type: 'ball2' }
            });

            bodies.push(ball1, ball2);

            return {
                bodies, ball1, ball2, winType: 'separate',
                checkWin: function () {
                    const dist = Math.hypot(ball1.position.x - ball2.position.x, ball1.position.y - ball2.position.y);
                    return dist > 220;
                }
            };
        }
    },


    {
        id: 6,
        name: "Lökd le a kockát!",
        objective: "Lökd le a piros kockát az asztalról a földre!",
        hint: "Rajzolj egy nehéz súlyt a kocka szélére, vagy lökd meg egy golyóval!",
        starTime: [6, 12],
        starInk: [75, 45],
        create: function (B, W, H) {
            const bodies = [];

            bodies.push(B.rectangle(W / 2, H - 10, W, 20, { isStatic: true, label: 'floor' }));
            bodies.push(B.rectangle(5, H / 2, 10, H, { isStatic: true, label: 'wall' }));
            bodies.push(B.rectangle(W - 5, H / 2, 10, H, { isStatic: true, label: 'wall' }));


            const tableTop = B.rectangle(400, 320, 240, 20, { isStatic: true, label: 'platform' });
            const legLeft = B.rectangle(300, 460, 20, 260, { isStatic: true, label: 'platform' });
            const legRight = B.rectangle(500, 460, 20, 260, { isStatic: true, label: 'platform' });
            bodies.push(tableTop, legLeft, legRight);


            const box = B.rectangle(400, 280, 50, 50, {
                friction: 0.1,
                restitution: 0.2,
                density: 0.0006,
                label: 'target',
                render: { type: 'button' }
            });
            bodies.push(box);

            return {
                bodies, box, winType: 'knock_off',
                checkWin: function () {
                    return box.position.y > H - 60 || box.position.x < 260 || box.position.x > 540;
                }
            };
        }
    },


    {
        id: 7,
        name: "Gombnyomás",
        objective: "Juttasd a golyót a piros célba!",
        hint: "Vezesd át a golyót a platformok között a gomb irányába!",
        starTime: [10, 20],
        starInk: [65, 35],
        create: function (B, W, H) {
            const bodies = [];

            bodies.push(B.rectangle(W / 2, H - 10, W, 20, { isStatic: true, label: 'floor' }));
            bodies.push(B.rectangle(5, H / 2, 10, H, { isStatic: true, label: 'wall' }));
            bodies.push(B.rectangle(W - 5, H / 2, 10, H, { isStatic: true, label: 'wall' }));


            bodies.push(B.rectangle(150, 200, 200, 16, { isStatic: true, label: 'platform' }));
            bodies.push(B.rectangle(450, 350, 300, 16, { isStatic: true, label: 'platform' }));


            const ball = B.circle(150, 160, 18, {
                restitution: 0.4, friction: 0.1, density: 0.0003, label: 'ball',
                render: { type: 'ball' }
            });
            bodies.push(ball);


            const goal = B.rectangle(W - 25, 420, 30, 45, {
                isStatic: true, isSensor: true, label: 'goal',
                render: { type: 'button' }
            });
            bodies.push(goal);

            return {
                bodies, ball, goal, winType: 'goal',
                checkWin: function () {
                    const all = Matter.Composite.allBodies(game.engine.world).filter(b => b !== goal && !b.isStatic);
                    return all.some(b => {
                        const dist = Math.hypot(b.position.x - goal.position.x, b.position.y - goal.position.y);
                        return dist < 32;
                    });
                }
            };
        }
    },


    {
        id: 8,
        name: "Oszlopdöntés",
        objective: "Döntsd le a magas ibolya oszlopot a platformról!",
        hint: "Rajzolj egy nehéz golyót a magasba, ami oldalról eltalálja az oszlop felső részét!",
        starTime: [6, 12],
        starInk: [75, 45],
        create: function (B, W, H) {
            const bodies = [];

            bodies.push(B.rectangle(W / 2, H - 10, W, 20, { isStatic: true, label: 'floor' }));
            bodies.push(B.rectangle(5, H / 2, 10, H, { isStatic: true, label: 'wall' }));
            bodies.push(B.rectangle(W - 5, H / 2, 10, H, { isStatic: true, label: 'wall' }));


            const tableTop = B.rectangle(400, 360, 160, 20, { isStatic: true, label: 'platform' });
            const tableLeg = B.rectangle(400, 480, 20, 220, { isStatic: true, label: 'platform' });
            bodies.push(tableTop, tableLeg);


            const pillar = B.rectangle(400, 240, 24, 180, {
                friction: 0.1,
                restitution: 0.2,
                density: 0.0006,
                label: 'target',
                render: { type: 'target' }
            });
            bodies.push(pillar);

            return {
                bodies, pillar, winType: 'topple_pillar',
                checkWin: function () {
                    return pillar.position.y > H - 120 || Math.abs(pillar.angle) > 1.25;
                }
            };
        }
    },


    {
        id: 9,
        name: "Átdobás",
        objective: "Katapultáld a sárga golyót a túloldalon lévő zöld zónába!",
        hint: "A jobb oldali piros zóna tiltott terület. Ejtőzz rá egy nehéz formát a mérleghinta jobb oldali üres végére, hogy átlődd a golyót a kapun!",
        starTime: [8, 15],
        starInk: [80, 50],
        create: function (B, W, H) {
            const bodies = [];

            bodies.push(B.rectangle(W / 2, H - 10, W, 20, { isStatic: true, label: 'floor' }));
            bodies.push(B.rectangle(5, H / 2, 10, H, { isStatic: true, label: 'wall' }));
            bodies.push(B.rectangle(W - 5, H / 2, 10, H, { isStatic: true, label: 'wall' }));



            bodies.push(B.rectangle(420, 400, 20, 400, { isStatic: true, label: 'platform' }));

            bodies.push(B.rectangle(420, 75, 20, 150, { isStatic: true, label: 'platform' }));


            const fulcrum = B.polygon(220, H - 30, 3, 20, { isStatic: true, label: 'platform' });
            bodies.push(fulcrum);


            const board = B.rectangle(220, H - 48, 200, 12, { render: { type: 'target' } });
            const lip = B.rectangle(122, H - 60, 6, 20, { render: { type: 'target' } });
            const plank = Matter.Body.create({
                parts: [board, lip],
                friction: 0.1,
                restitution: 0.2,
                density: 0.0015,
                label: 'target'
            });
            bodies.push(plank);


            const ball = B.circle(144, H - 65, 18, {
                restitution: 0.5, friction: 0.1, density: 0.00008, label: 'ball',
                render: { type: 'ball' }
            });
            bodies.push(ball);


            const goal = B.rectangle(700, H - 40, 80, 30, {
                isStatic: true, isSensor: true, label: 'goal',
                render: { type: 'goal' }
            });
            bodies.push(goal);

            return {
                bodies, ball, goal, winType: 'goal',
                noDrawZones: [

                    { x: 420, y: 0, w: 380, h: 600 }
                ],
                checkWin: function () {
                    const dist = Math.hypot(ball.position.x - goal.position.x, ball.position.y - goal.position.y);
                    return dist < 38;
                }
            };
        }
    },


    {
        id: 10,
        name: "Végső megosztás",
        objective: "Juttasd a sárga golyót a bal falhoz, az ibolyát pedig a jobb falhoz!",
        hint: "Építs lejtőket mindkét irányba, vagy lökd meg őket egyszerre két oldalt!",
        starTime: [15, 30],
        starInk: [50, 25],
        create: function (B, W, H) {
            const bodies = [];

            bodies.push(B.rectangle(W / 2, H - 10, W, 20, { isStatic: true, label: 'floor' }));
            bodies.push(B.rectangle(5, H / 2, 10, H, { isStatic: true, label: 'wall' }));
            bodies.push(B.rectangle(W - 5, H / 2, 10, H, { isStatic: true, label: 'wall' }));


            bodies.push(B.rectangle(400, 280, 220, 16, { isStatic: true, label: 'platform' }));


            const ball1 = B.circle(360, 240, 16, {
                restitution: 0.4, friction: 0.1, density: 0.0003, label: 'ball',
                render: { type: 'ball' }
            });

            const ball2 = B.circle(440, 240, 16, {
                restitution: 0.4, friction: 0.1, density: 0.0003, label: 'ball2',
                render: { type: 'ball2' }
            });

            bodies.push(ball1, ball2);

            return {
                bodies, ball1, ball2, winType: 'split_walls',
                checkWin: function () {
                    return ball1.position.x < 32 && ball2.position.x > W - 32;
                }
            };
        }
    }
];
