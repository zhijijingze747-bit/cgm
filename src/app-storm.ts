import * as THREE from "three";
import * as CANNON from "cannon-es";
import * as TWEEN from "@tweenjs/tween.js";
import { createNoise2D } from "simplex-noise";
import raindropImage from "./raindrop.png";

// 嵐の夜、雨に濡れた起伏地形を車で走り抜けるシーン。
// 学んだ技術: simplex-noiseによる地形生成(app-04) + cannon-esの車両物理(app-12/app)
// + パーティクル雨(app-09) + Tween.jsによる雷フラッシュ(app-11) を組み合わせている。
class ThreeJSContainer {
    private scene!: THREE.Scene;
    private camera!: THREE.PerspectiveCamera;
    private tweenGroup = new TWEEN.Group();

    // 画面部分の作成(表示する枠ごとに)
    public createRendererDOM = (width: number, height: number, cameraPos: THREE.Vector3) => {
        const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
        renderer.setSize(width, height);
        renderer.setClearColor(new THREE.Color(0x05070a));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        // カメラの設定(以降は追従カメラが毎フレーム位置を更新する)
        this.camera = new THREE.PerspectiveCamera(70, width / height, 0.1, 1000);
        this.camera.position.copy(cameraPos);
        this.camera.lookAt(new THREE.Vector3(0, 0, 0));

        this.createScene();

        const render: FrameRequestCallback = (_time) => {
            renderer.render(this.scene, this.camera);
            requestAnimationFrame(render);
        };
        requestAnimationFrame(render);

        renderer.domElement.style.cssFloat = "left";
        renderer.domElement.style.margin = "10px";
        return renderer.domElement;
    };

    // 情報パネルの作成
    public createInfoDOM = () => {
        const div = document.createElement("div");
        div.style.cssFloat = "left";
        div.style.margin = "10px";
        div.style.maxWidth = "260px";
        div.style.fontFamily = "sans-serif";
        div.style.color = "#dfe8ff";
        div.innerHTML =
            "<h2 style='margin:0 0 8px;'>Storm Drive</h2>" +
            "<p style='margin:4px 0;line-height:1.5;'>嵐の夜、雨に濡れた起伏地形の道を車で走り抜けるシーン。</p>" +
            "<p style='margin:4px 0;line-height:1.6;'>↑ / ↓ : アクセル / バック<br>← / → : ステアリング</p>";
        return div;
    };

    // シーンの作成(全体で1回)
    private createScene = () => {
        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.FogExp2(0x0c1116, 0.016);

        const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
        world.defaultContactMaterial.friction = 0.7;
        world.defaultContactMaterial.restitution = 0.05;

        // ===== 地形(simplex-noiseの起伏 + 中央に平坦な道を残す) =====
        const terrainSize = 120;
        const segments = 48;
        const half = terrainSize / 2;
        const elementSize = terrainSize / segments;
        const roadHalfWidth = 9;
        const roadFalloff = 6;

        const noise2D = createNoise2D();
        const terrainHeight = (x: number, y: number): number => {
            const roadFactor = THREE.MathUtils.smoothstep(Math.abs(y), roadHalfWidth, roadHalfWidth + roadFalloff);
            const hill = noise2D(x * 0.035, y * 0.035) * 3.2 + noise2D(x * 0.09, y * 0.09) * 1.1;
            return hill * roadFactor;
        };

        const terrainGeometry = new THREE.PlaneGeometry(terrainSize, terrainSize, segments, segments);
        const posAttr = terrainGeometry.attributes.position as THREE.BufferAttribute;
        const colors = new Float32Array(posAttr.count * 3);
        const colorRoad = new THREE.Color(0x3a4650);
        const colorMud = new THREE.Color(0x40331f);
        const colorGrass = new THREE.Color(0x2c4326);
        for (let i = 0; i < posAttr.count; i++) {
            const x = posAttr.getX(i);
            const y = posAttr.getY(i);
            const h = terrainHeight(x, y);
            posAttr.setZ(i, h);

            const c = Math.abs(y) < roadHalfWidth
                ? colorRoad
                : colorMud.clone().lerp(colorGrass, THREE.MathUtils.clamp(h / 4, 0, 1));
            colors[i * 3] = c.r;
            colors[i * 3 + 1] = c.g;
            colors[i * 3 + 2] = c.b;
        }
        terrainGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
        terrainGeometry.computeVertexNormals();

        const terrainMaterial = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 45, specular: 0x1b2530 });
        const terrainMesh = new THREE.Mesh(terrainGeometry, terrainMaterial);
        terrainMesh.rotateX(-Math.PI / 2);
        terrainMesh.receiveShadow = true;
        this.scene.add(terrainMesh);

        // 物理側の地形(見た目の地形と同じ関数で高さを算出し、同じ回転を与えて整合させる)
        const heightfieldData: number[][] = [];
        for (let i = 0; i <= segments; i++) {
            const x = i * elementSize - half;
            const column: number[] = [];
            for (let j = 0; j <= segments; j++) {
                const y = j * elementSize - half;
                column.push(terrainHeight(x, y));
            }
            heightfieldData.push(column);
        }
        const heightfieldShape = new CANNON.Heightfield(heightfieldData, { elementSize });
        const terrainBody = new CANNON.Body({ mass: 0 });
        terrainBody.addShape(heightfieldShape, new CANNON.Vec3(-half, -half, 0));
        terrainBody.quaternion.set(terrainMesh.quaternion.x, terrainMesh.quaternion.y, terrainMesh.quaternion.z, terrainMesh.quaternion.w);
        world.addBody(terrainBody);

        // ===== 車両(cannon-esのRigidVehicle) =====
        const carBody = new CANNON.Body({ mass: 6 });
        carBody.addShape(new CANNON.Box(new CANNON.Vec3(2, 0.5, 1)));
        carBody.position.set(0, terrainHeight(0, 0) + 1.4, 0);

        const vehicle = new CANNON.RigidVehicle({ chassisBody: carBody });

        const carGroup = new THREE.Group();
        const bodyMesh = new THREE.Mesh(
            new THREE.BoxGeometry(4, 1, 2),
            new THREE.MeshStandardMaterial({ color: 0xc0203a, metalness: 0.6, roughness: 0.35 })
        );
        bodyMesh.castShadow = true;
        carGroup.add(bodyMesh);

        const cabinMesh = new THREE.Mesh(
            new THREE.BoxGeometry(2, 0.7, 1.7),
            new THREE.MeshPhysicalMaterial({ color: 0x0b1622, roughness: 0.15, metalness: 0.2, transmission: 0.4, transparent: true, opacity: 0.85 })
        );
        cabinMesh.position.set(-0.2, 0.85, 0);
        cabinMesh.castShadow = true;
        carGroup.add(cabinMesh);

        // ヘッドライト(前方を照らすスポットライト)
        const headlightGeometry = new THREE.SphereGeometry(0.12, 12, 12);
        const headlightMaterial = new THREE.MeshBasicMaterial({ color: 0xfff2c8 });
        [1, -1].forEach((side) => {
            const bulb = new THREE.Mesh(headlightGeometry, headlightMaterial);
            bulb.position.set(2, 0.1, side * 0.75);
            carGroup.add(bulb);

            const spot = new THREE.SpotLight(0xfff2c8, 12, 45, Math.PI / 7, 0.4, 1.2);
            spot.position.set(2, 0.1, side * 0.75);
            const target = new THREE.Object3D();
            target.position.set(12, -1.5, side * 0.75);
            carGroup.add(target);
            spot.target = target;
            carGroup.add(spot);
        });

        // テールランプ(赤い発光球)
        const tailMaterial = new THREE.MeshBasicMaterial({ color: 0xff2233 });
        [1, -1].forEach((side) => {
            const tail = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), tailMaterial);
            tail.position.set(-2, 0.15, side * 0.8);
            carGroup.add(tail);
        });

        this.scene.add(carGroup);

        // タイヤ
        const wheelRadius = 0.55;
        const wheelShape = new CANNON.Sphere(wheelRadius);
        const wheelGeometry = new THREE.SphereGeometry(wheelRadius, 16, 16);
        const wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
        const wheelMeshes: THREE.Mesh[] = [];
        const wheelBodies: CANNON.Body[] = [];

        const addWheel = (x: number, z: number) => {
            const wheelBody = new CANNON.Body({ mass: 1 });
            wheelBody.addShape(wheelShape);
            wheelBody.angularDamping = 0.4;
            vehicle.addWheel({ body: wheelBody, position: new CANNON.Vec3(x, -0.2, z) });

            const mesh = new THREE.Mesh(wheelGeometry, wheelMaterial);
            mesh.castShadow = true;
            this.scene.add(mesh);

            wheelBodies.push(wheelBody);
            wheelMeshes.push(mesh);
        };
        // 0:前左 1:前右 2:後左 3:後右
        addWheel(1.4, 1.1);
        addWheel(1.4, -1.1);
        addWheel(-1.4, 1.1);
        addWheel(-1.4, -1.1);
        vehicle.addToWorld(world);

        const driveForce = 20;
        const steerAngle = THREE.MathUtils.degToRad(28);
        document.addEventListener("keydown", (event) => {
            switch (event.key) {
                case "ArrowUp":
                    // 前輪側(+X、ヘッドライトのある向き)へ進めるため負の力を与える
                    vehicle.setWheelForce(-driveForce, 2);
                    vehicle.setWheelForce(-driveForce, 3);
                    break;
                case "ArrowDown":
                    vehicle.setWheelForce(driveForce, 2);
                    vehicle.setWheelForce(driveForce, 3);
                    break;
                case "ArrowRight":
                    vehicle.setSteeringValue(-steerAngle, 0);
                    vehicle.setSteeringValue(-steerAngle, 1);
                    break;
                case "ArrowLeft":
                    vehicle.setSteeringValue(steerAngle, 0);
                    vehicle.setSteeringValue(steerAngle, 1);
                    break;
            }
        });
        document.addEventListener("keyup", (event) => {
            switch (event.key) {
                case "ArrowUp":
                case "ArrowDown":
                    vehicle.setWheelForce(0, 2);
                    vehicle.setWheelForce(0, 3);
                    break;
                case "ArrowRight":
                case "ArrowLeft":
                    vehicle.setSteeringValue(0, 0);
                    vehicle.setSteeringValue(0, 1);
                    break;
            }
        });

        // ===== 雨(パーティクル) =====
        const rainCount = 3000;
        const rainRangeXZ = terrainSize;
        const rainHeight = 40;
        const rainGeometry = new THREE.BufferGeometry();
        const rainPositions = new Float32Array(rainCount * 3);
        for (let i = 0; i < rainCount; i++) {
            rainPositions[i * 3] = (Math.random() - 0.5) * rainRangeXZ;
            rainPositions[i * 3 + 1] = Math.random() * rainHeight;
            rainPositions[i * 3 + 2] = (Math.random() - 0.5) * rainRangeXZ;
        }
        rainGeometry.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
        const rainTexture = new THREE.TextureLoader().load(raindropImage);
        const rainMaterial = new THREE.PointsMaterial({
            size: 0.6,
            map: rainTexture,
            color: 0xaad4ff,
            transparent: true,
            opacity: 0.55,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        });
        const rain = new THREE.Points(rainGeometry, rainMaterial);
        this.scene.add(rain);

        const rainSpeed = 26;
        const windX = 3;
        const updateRain = (dt: number) => {
            const attr = rain.geometry.getAttribute("position") as THREE.BufferAttribute;
            for (let i = 0; i < rainCount; i++) {
                let x = attr.getX(i) + windX * dt;
                let y = attr.getY(i) - rainSpeed * dt;
                if (y < -1) {
                    y = rainHeight;
                    x = (Math.random() - 0.5) * rainRangeXZ;
                    attr.setZ(i, (Math.random() - 0.5) * rainRangeXZ);
                }
                if (x > half) x -= rainRangeXZ;
                if (x < -half) x += rainRangeXZ;
                attr.setX(i, x);
                attr.setY(i, y);
            }
            attr.needsUpdate = true;
        };

        // ===== ライト =====
        const ambientLight = new THREE.AmbientLight(0x33445a, 0.95);
        this.scene.add(ambientLight);

        const moonLight = new THREE.DirectionalLight(0x8fa8ff, 0.9);
        moonLight.position.set(-30, 45, -20);
        moonLight.castShadow = true;
        moonLight.shadow.mapSize.set(2048, 2048);
        moonLight.shadow.camera.left = -70;
        moonLight.shadow.camera.right = 70;
        moonLight.shadow.camera.top = 70;
        moonLight.shadow.camera.bottom = -70;
        moonLight.shadow.camera.far = 150;
        this.scene.add(moonLight);
        this.scene.add(moonLight.target);

        const flashLight = new THREE.DirectionalLight(0xffffff, 0);
        flashLight.position.set(20, 60, -40);
        this.scene.add(flashLight);

        // ===== 雷(Tween.jsによる明滅アニメーション) =====
        const fogBaseColor = new THREE.Color(0x0c1116);
        const fogFlashColor = new THREE.Color(0xaeb9c2);
        const flashState = { v: 0 };
        const applyFlash = (v: number, peak: number) => {
            flashLight.intensity = v * peak;
            ambientLight.intensity = 0.95 + v * 1.8;
            (this.scene.fog as THREE.FogExp2).color.copy(fogBaseColor).lerp(fogFlashColor, v * 0.8);
        };
        const fireFlash = (peak: number) => {
            const up = new TWEEN.Tween(flashState).to({ v: 1 }, 60 + Math.random() * 40).easing(TWEEN.Easing.Quadratic.Out);
            const down = new TWEEN.Tween(flashState).to({ v: 0 }, 200 + Math.random() * 200).easing(TWEEN.Easing.Quadratic.In);
            up.onUpdate(() => applyFlash(flashState.v, peak));
            down.onUpdate(() => applyFlash(flashState.v, peak));
            up.chain(down);
            up.start();
            this.tweenGroup.add(up, down);
        };
        const scheduleLightning = () => {
            const delay = 3000 + Math.random() * 6000;
            setTimeout(() => {
                const peak = 6 + Math.random() * 6;
                fireFlash(peak);
                if (Math.random() < 0.4) {
                    setTimeout(() => fireFlash(peak * 0.7), 120);
                }
                scheduleLightning();
            }, delay);
        };
        scheduleLightning();

        // ===== 追従カメラ =====
        const chaseOffsetLocal = new THREE.Vector3(-7, 3.2, 0);
        const desiredCamPos = new THREE.Vector3();
        const smoothedLookAt = new THREE.Vector3(carBody.position.x, carBody.position.y, carBody.position.z);
        const carQuat = new THREE.Quaternion();

        // 毎フレームのupdateを呼んで，更新
        const update: FrameRequestCallback = (time) => {
            world.fixedStep();
            this.tweenGroup.update(time);
            updateRain(1 / 60);

            carGroup.position.set(carBody.position.x, carBody.position.y, carBody.position.z);
            carGroup.quaternion.set(carBody.quaternion.x, carBody.quaternion.y, carBody.quaternion.z, carBody.quaternion.w);

            for (let i = 0; i < wheelBodies.length; i++) {
                wheelMeshes[i].position.set(wheelBodies[i].position.x, wheelBodies[i].position.y, wheelBodies[i].position.z);
                wheelMeshes[i].quaternion.set(wheelBodies[i].quaternion.x, wheelBodies[i].quaternion.y, wheelBodies[i].quaternion.z, wheelBodies[i].quaternion.w);
            }

            carQuat.set(carBody.quaternion.x, carBody.quaternion.y, carBody.quaternion.z, carBody.quaternion.w);
            desiredCamPos.copy(chaseOffsetLocal).applyQuaternion(carQuat).add(carGroup.position);
            this.camera.position.lerp(desiredCamPos, 0.08);
            smoothedLookAt.lerp(new THREE.Vector3(carGroup.position.x, carGroup.position.y + 1, carGroup.position.z), 0.15);
            this.camera.lookAt(smoothedLookAt);

            requestAnimationFrame(update);
        };
        requestAnimationFrame(update);
    };
}

window.addEventListener("DOMContentLoaded", init);

function init() {
    const container = new ThreeJSContainer();

    const viewport = container.createRendererDOM(900, 600, new THREE.Vector3(-7, 5, 0));
    document.body.appendChild(viewport);

    const infoDOM = container.createInfoDOM();
    document.body.appendChild(infoDOM);
}
