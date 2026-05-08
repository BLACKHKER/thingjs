class Queue{
    constructor(){
        this.count = 0;
        this.lowestCount = 0;
        this.items = {};
    }

    enqueue(element){
        this.items[this.count] = element;
        this.count += 1;
    }

    isEmpty(){
        return this.count - this.lowestCount === 0;
    }

    size(){
        return this.count - this.lowestCount;
    }

    dequeue(){
        if(this.isEmpty()){
            return undefined;
        } else {
            const result = this.items[this.lowestCount];
            delete this.items[this.lowestCount]; //释放内存
            this.lowestCount += 1;
            return result;
        }
    }
}

var queue = new Queue();

// const url = 'ws://121.43.37.161:8085/mqtt';
const url_localtest = 'ws://192.168.0.104:8083/mqtt';

var car = null;
var man = null;
var prev_state = null;
var state = 'Stand';
var heatmap = null;

var app = null;

var origin = [1,0,3]

var follow = false;

//动态物体位姿列表
var obj_list = [{'id':'1', 'type':'car','x':'0', 'y':'0'},
                {'id':'2', 'type':'human', 'x':'200', 'y':'200'}]

var man0 = null
var man1 = null
var man2 = null

var man_list = []

THING.Utils.dynamicLoad([
    'https://www.thingjs.com/static/lib/mqtt.js',
], function () {
    app = new THING.App({ 
        url: '/api/scene/4d34d0b7e442bbd025dc3d3e'
    });
    
    new THING.widget.Button('相机位姿', function() {
        console.log(app.camera.position, app.camera.target);
    });
    new THING.widget.Button('相机俯视', function() {
        app.camera.flyTo({
            'position':[2, 7, 1.5],
            'target':[2, 0, 1.4],
            'time':2000,
            'complete':function(ev){}
        })
    });
    new THING.widget.Button('第一摄像头视图',function(){
        app.camera.flyTo({
            'position':[3.27,2.73,5.26],
            'target':[3.26, 2.22, 4.28],
            'time':2000,
            'complete':function(ev){}
        })
    });
    new THING.widget.Button('第二摄像头视图',function(){
        app.camera.flyTo({
            'position':[6.3, 3, 0.84],
            'target':[3.75, 0.21, 0.2],
            'time':2000,
            'complete':function(ev){}
        })
    });

    new THING.widget.Button('热力图显示/隐藏', function() {
        heatmap.visible = !heatmap.visible;
    });

    new THING.widget.Button('视角跟随小车', function() {
        if(!follow){
            // 每一帧设置摄像机位置和目标点
            app.query('car')[0].on('update', function () {
                // 摄像机位置为移动小车后上方
                // 为了便于计算，这里用了坐标转换，将相对于小车的位置转换为世界坐标
                app.camera.position = car.selfToWorld([0, 5, -10]);
                // 摄像机目标点为移动小车的坐标
                app.camera.target = car.position;
            }, '自定义摄像机跟随');
            follow = true
        }else{
            app.query('car')[0].off('update', null, '自定义摄像机跟随');
            follow = false
        }
    })
    app.on('load', function(ev){

        var mqclass = new MQConnection(url_localtest); // 创建mq服务类
        mqclass.subscribe("Location", messageHandler_Location);
        mqclass.subscribe("wifiheatmap", messageHandler_Heatmap);
        mqclass.subscribe("Animation", messageHandler_Animation);
        mqclass.subscribe("people", messageHandler_people);
        // mqclass.subscribe("vehicle_data", messageHandler_vehicledata);
        mqclass.initConnection();


        app.camera.flyTo({
            'position':[-2,6.15,1.8],
            'target':[2.9,-0.18,1.8],
            'time':1,
            "complete":function(){
                car = app.query('car')[0];
                car.position = origin;
                app.query('man')[0].visible = false;
                // man = app.query('man')[0];
                // 创建Thing
                man = app.create({
                    type: 'Thing',
                    name: 'Success',
                    url: '/api/models/986096f683494b94903465fa437a425a/0/gltf/', 
                    position: [0, 0, -0.5],
                    scale: [0.4, 0.4, 0.4],
                    angles: [0, 0, 0],
                    complete: function () {
                        stand(man)
                        man.visible = false
                    }
                });

                man0 = app.create({
                    type: 'Thing',
                    name: 'Success',
                    url: '/api/models/986096f683494b94903465fa437a425a/0/gltf/', 
                    position: [0, 0, -0.5],
                    scale: [0.4, 0.4, 0.4],
                    angles: [0, 0, 0],
                    complete: function () {
                        stand(man0)
                        man0.visible = false
                    }
                });
                man1 = app.create({
                    type: 'Thing',
                    name: 'Success',
                    url: '/api/models/986096f683494b94903465fa437a425a/0/gltf/', 
                    position: [0, 0, -1],
                    scale: [0.4, 0.4, 0.4],
                    angles: [0, 0, 0],
                    complete: function () {
                        stand(man1)
                        man1.visible = false
                    }
                });
                man2 = app.create({
                    type: 'Thing',
                    name: 'Success',
                    url: '/api/models/986096f683494b94903465fa437a425a/0/gltf/', 
                    position: [0, 0, 0],
                    scale: [0.4, 0.4, 0.4],
                    angles: [0, 0, 0],
                    complete: function () {
                        stand(man2)
                        man2.visible = false
                    }
                });
                man_list.push(man0)
                man_list.push(man1)
                man_list.push(man2)
                heatmap = app.create({
                        parent: app.query('房间')[0],
                        localPosition: [0, 0.05, 0],
                        type: "Heatmap",
                        name: 'plane05',
                        width: 37.647, // 宽度 单位米
                        height: 64.706, // 长度 单位米
                        minValue: 0,
                        maxValue: 100,
                        radius: 1, // 单个点的热力影响半径
                        alpha: true, // 未插值区域是否透明（默认为 false ）
                        mosaic: false, // 是否使用马赛克效果
                        mosaicSize: 2, // 马赛克 大小
                        colorMap: [
                            { value: 30, color: [0, 0, 255] },      // 蓝色
                            { value: 60, color: [255, 255, 0] },     // 绿色
                            { value: 90, color: [255, 0, 0] }     // 红色
                        ],
                        complete: function () {
                            // initThingJsTip("热力图创建完成");
                        }
                    })
                heatmap.rotateX(90);
            }
        })
    })
    app.on('update', function(){

        // if(app.query('Success').length > 0){
        //     man = app.query('Success')[0];
        //     //动画逻辑B
        //     if(prev_state!==state){
        //         let lt = THING.LoopType.No;
        //         if(state==='Stand'||state==='Walk'){
        //             lt = THING.LoopType.Repeat;
        //         }
        //         man.playAnimation({
        //             name: state,
        //             // 循环类型
        //             // THING.LoopType.Repeat 不断循环
        //             // THING.LoopType.No 不循环
        //             loopType: lt, // 往复循环
        //             complete: function(){
        //                 prev_state = state
        //                 state = 'Stand'
        //             }
        //         });
        //         prev_state = state
        //     }
        // }
    })
})

let jsondata = {};
//MQTT位置信息传输
class MQConnection {
    /**
     * 构造器
     */
    constructor(url) {
        this.init(url);
    }
    /**
     * 初始化
     */
    init(url) {
        // 数据推送的url，可修改为自己的服务地址
        this.socketUrl = url;
        this.options = {
            clienId: 'mqtt_' + Math.random().toString(16).substr(2, 8)  // 客户端标识id
        }
        // 连接
        this.mqttClient = null;
        //this.initConnection();
        this.subscribeList = []
    }
    /**
     * 初始化连接
     */
    initConnection() {
        var _this = this;
        if (_this.mqttClient != null) return;
        const client = _this.mqttClient;
        _this.mqttClient = mqtt.connect(_this.socketUrl);
        _this.mqttClient.on('connect', function () {
            console.log('连接成功:',_this.socketUrl);
            _this.subscribeList.map(item => {
                _this.mqttClient.subscribe(item.topic, function () {
                    console.log('从'+_this.socketUrl+'成功订阅话题:', item.topic);
                });
            })
        })

        _this.mqttClient.on('message', (topic, message) => {
            console.log('从话题' + topic + '接收到数据:' + message)
            const handler = _this.subscribeList.
                            find(item => item.topic === topic).messageHandler;
            handler(message);
        })

        _this.mqttClient.on('error', function (error) {
            console.log('连接失败！');
            console.log(error);
        })
    }

    subscribe(topic, messageHandler){
        var _this = this;
        _this.subscribeList.push({
            topic: topic,
            messageHandler: messageHandler
        })
    }

    /**
     * 关闭连接
     */
    disconnection() {
        console.log('连接已关闭！');
        this.mqttClient.end();
        this.mqttClient = null;
    }
}

const messageHandler_vehicledata = (message) => {
    let data = message.toString();
    jsondata = JSON.parse(data.replace(/'/g,"\""));

    if(jsondata.length>0){
        obj_list = jsondata
    }

    let cur_man_list = obj_list.filter(obj=>{
        return obj.type==='human'
    })
    if(man_list.length>0){
        for(i=0;i<man_list.length;i++){
            man_list[i].visible = false
        }
        if(cur_man_list.length>0){
            for(i=0;i<cur_man_list.length;i++){
                man_list[i].visible = true
                let x = parseInt(cur_man_list[i].x) * 0.01
                let y = parseInt(cur_man_list[i].y) * 0.01
                man_list[i].position=[origin[0] + x,0,origin[2] - y]
            }
        }
    }
    
    // let cur_car_list = obj_list.filter(obj=>{
    //     return obj.type==='car'
    // })


    // if(cur_car_list.length>0){
    //     let x = parseInt(cur_car_list[0].x * 0.01)
    //     let y = parseInt(cur_car_list[0].y * 0.01)
    //     car.position = [origin[0] + x,0,origin[2] - y]
    // }
}

let collectingData = false;
let dataArray = [];
const messageHandler_Heatmap = (message) => {
    let data = message.toString(); 
    jsondata = JSON.parse(data.replace(/'/g,"\""));

    if (!jsondata.data[0].flag||jsondata.data[0].flag === 0) {
        collectingData = true;
    }

    if (collectingData && jsondata.data[0].flag === 1) {
        collectingData = false;
        console.log("热力图数据接收完成");
        heatmap.setData(dataArray);
        initThingJsTip("热力图创建完成");
        dataArray = []
    }

    if (collectingData) {
        const values = jsondata.data[0]; 
        let rssi = 120 - values.RSSI*(-1);
        if(rssi<0){
            rssi = 0
        }
        let dataEntry = [values.X - 18.82,
                            32.35 - values.Y,
                            rssi];
        // let dataEntry = [values.X,values.Y,120+values.RSSI];
        dataArray.push(dataEntry);
    }
}

var flag = false;
var line = null;
const messageHandler_Location = (message) => {
    car.visible = true;
    let data = message.toString(); 
    jsondata = JSON.parse(data.replace(/'/g,"\""));
    let location = jsondata.data[0]
    let position = [origin[0] + location.x/100, 
                    0, 
                    origin[2] - location.y/100];
    let p1 = position
    let p0 = car.position
    if(Math.sqrt((p1[0]-p0[0])*(p1[0]-p0[0])+(p1[2]-p0[2])*(p1[2]-p0[2]))>0.02){
        let path = [p0, p1]
        car.movePath({
            orientToPath: true, // 对象移动时沿向路径方向
            path: path, // 路径坐标点数组
            time: 300, // 路径总时间 毫秒
            delayTime: 0, // 延时 1s 执行
            lerpType: null, // 插值类型（默认为线性插值）此处设置为不插值
        });
    }
    // car.moveTo({
    //     'position': position,
    //     'time': 300,
    //     'complete':function(){
    //     }
    // })

    // car.position = position
    // car.angles = angles
    // car.position = position

    // app.camera.flyTo({
    //     'position':[car.position[0]-Math.cos(location.angle*Math.PI/180),
    //                 1,
    //                 car.position[2]+Math.sin(location.angle*Math.PI/180)
    //                 ],
    //     'target':[car.position[0]+Math.cos(location.angle*Math.PI/180),
    //               0,
    //               car.position[2]-Math.sin(location.angle*Math.PI/180)],
    //     'time':0,
    //     'complete':function(){
    //     }
    // })
    // // 观察某物体
    // app.camera.fit(car);
    
    // // 从顶部观察物体，距离物体3倍自身包围盒半径
    // app.camera.fit({
    //     object: car,
    //     xAngle: 90, // 绕物体自身X轴旋转角度
    //     yAngle: 135, // 绕物体自身Y轴旋转角度
    //     radiusFactor: 10, // 物体包围盒半径的倍数
    // });
}

const actions = ["Stand","Walk","RaiseBothHand","Crouch"]
var acting = false

const messageHandler_Animation = (message) => {
    let data = message.toString(); 
    jsondata = JSON.parse(data.replace(/'/g,"\""));
    let action = jsondata.data[0];
    //动画逻辑A
    // queue.enqueue(action);
    // if(!acting){
    //     act(man);
    //     acting = true
    // }

    //动画逻辑B
    prev_state = state;
    state = action;
}

function act(man){
    // 动画逻辑A
    // man.playAnimation({
    //     name: queue.dequeue(),
    //     // 循环类型
    //     // THING.LoopType.Repeat 不断循环
    //     // THING.LoopType.No 不循环
    //     loopType: THING.LoopType.No,
    //     complete: function(){
    //         if(!queue.isEmpty()){
    //             act(man);
    //         }else{
    //             acting = false
    //             stand(man);
    //         }
    //         // console.log("finish");
    //     }
    // });
}

function stand(human){
        human.playAnimation({
        name: 'Stand',
        // 循环类型
        // THING.LoopType.Repeat 不断循环
        // THING.LoopType.No 不循环
        loopType: THING.LoopType.Repeat,
        complete: function(){
            // console.log("finish");
        }
    });
}

function walk(human){
        human.playAnimation({
        name: 'Walk',
        // 循环类型
        // THING.LoopType.Repeat 不断循环
        // THING.LoopType.No 不循环
        loopType: THING.LoopType.Repeat,
        complete: function(){
            // console.log("finish");
        }
    });
}

const messageHandler_people = (message) => {
    let data = message.toString(); 
    jsondata = JSON.parse(data.replace(/'/g,"\""));
    
    let people = jsondata.data;
    if(people.length===0){
        man0.visible = false
        man1.visible = false
        man2.visible = false
    }else if(people.length===1){
        man0.visible = true
        man1.visible = false
        man2.visible = false
        person = people[0].data
        let position = [origin[0]+person[0].x*0.01,
                        0,
                        origin[2]-person[0].y*0.01];
        let p1 = position
        let p0 = man0.position
        if(Math.sqrt((p1[0]-p0[0])*(p1[0]-p0[0])+(p1[2]-p0[2])*(p1[2]-p0[2]))>0.02){
            let path = [p1]
            man0.movePath({
                orientToPath: true, // 对象移动时沿向路径方向
                path: path, // 路径坐标点数组
                time: 0, // 路径总时间 毫秒
                delayTime: 0, // 延时 1s 执行
                lerpType: null, // 插值类型（默认为线性插值）此处设置为不插值
            });
        }
    }else if(people.length===2){
        man0.visible = true
        man1.visible = true
        man2.visible = false
        person = people[0].data
        let position = [origin[0]+person[0].x*0.01,
                        0,
                        origin[2]-person[0].y*0.01];
        let p1 = position
        let p0 = man0.position
        if(Math.sqrt((p1[0]-p0[0])*(p1[0]-p0[0])+(p1[2]-p0[2])*(p1[2]-p0[2]))>0.02){
            let path = [p1]
            man0.movePath({
                orientToPath: true, // 对象移动时沿向路径方向
                path: path, // 路径坐标点数组
                time: 0, // 路径总时间 毫秒
                delayTime: 0, // 延时 1s 执行
                lerpType: null, // 插值类型（默认为线性插值）此处设置为不插值
            });
        }
        person = people[1].data
        position = [origin[0]+person[0].x*0.01,
                        0,
                        origin[2]-person[0].y*0.01];
        p1 = position
        p0 = man1.position
        if(Math.sqrt((p1[0]-p0[0])*(p1[0]-p0[0])+(p1[2]-p0[2])*(p1[2]-p0[2]))>0.02){
            let path = [p1]
            man1.movePath({
                orientToPath: true, // 对象移动时沿向路径方向
                path: path, // 路径坐标点数组
                time: 0, // 路径总时间 毫秒
                delayTime: 0, // 延时 1s 执行
                lerpType: null, // 插值类型（默认为线性插值）此处设置为不插值
            });
        }
    }else{
        man0.visible = true
        man1.visible = true
        man2.visible = true
        person = people[0].data
        let position = [origin[0]+person[0].x*0.01,
                        0,
                        origin[2]-person[0].y*0.01];
        let p1 = position
        let p0 = man0.position
        if(Math.sqrt((p1[0]-p0[0])*(p1[0]-p0[0])+(p1[2]-p0[2])*(p1[2]-p0[2]))>0.02){
            let path = [p1]
            man0.movePath({
                orientToPath: true, // 对象移动时沿向路径方向
                path: path, // 路径坐标点数组
                time: 0, // 路径总时间 毫秒
                delayTime: 0, // 延时 1s 执行
                lerpType: null, // 插值类型（默认为线性插值）此处设置为不插值
            });
        }
        person = people[1].data
        position = [origin[0]+person[0].x*0.01,
                        0,
                        origin[2]-person[0].y*0.01];
        p1 = position
        p0 = man1.position
        if(Math.sqrt((p1[0]-p0[0])*(p1[0]-p0[0])+(p1[2]-p0[2])*(p1[2]-p0[2]))>0.02){
            let path = [p1]
            man1.movePath({
                orientToPath: true, // 对象移动时沿向路径方向
                path: path, // 路径坐标点数组
                time: 0, // 路径总时间 毫秒
                delayTime: 0, // 延时 1s 执行
                lerpType: null, // 插值类型（默认为线性插值）此处设置为不插值
            });
        }
        person = people[2].data
        position = [origin[0]+person[0].x*0.01,
                        0,
                        origin[2]-person[0].y*0.01];
        p1 = position
        p0 = man2.position
        if(Math.sqrt((p1[0]-p0[0])*(p1[0]-p0[0])+(p1[2]-p0[2])*(p1[2]-p0[2]))>0.02){
            let path = [p1]
            man2.movePath({
                orientToPath: true, // 对象移动时沿向路径方向
                path: path, // 路径坐标点数组
                time: 0, // 路径总时间 毫秒
                delayTime: 0, // 延时 1s 执行
                lerpType: null, // 插值类型（默认为线性插值）此处设置为不插值
            });
        }
    }

}
