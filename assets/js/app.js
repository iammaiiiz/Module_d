const dropFile = document.querySelector('#dropFile')
const selectFile = document.querySelector('#selectFile')
const preview = document.querySelector('#preview')
const slide = document.querySelector('#slide')
const optionModes = document.querySelectorAll('.optionModes label')
const optionThemes = document.querySelectorAll('.optionThemes label')
const order = document.querySelector('#order')
const duration = document.querySelector('#duration')
const btns = document.querySelectorAll('.btns button , .btns input')
const dialog = document.querySelector('dialog')
const dialogOption = document.querySelectorAll('dialog div')
const modes = ['manual','auto','random']
const themes = 'abcdefgh'
const samples = [
    {
        src: './assets/Sample-Photos/basilique-notre-dame-de-fourviere-lyon.jpg',
        caption: 'basilique notre dame de fourviere lyon',
    },
    {
        src: './assets/Sample-Photos/beautiful-view-in-lyon.jpg',
        caption: 'beautiful view in lyon',
    },
    {
        src: './assets/Sample-Photos/place-bellecour-lyon.jpg',
        caption: 'place bellecour lyon',
    },
    {
        src: './assets/Sample-Photos/tour-metalique-lyon.jpg',
        caption: 'tour metalique lyon',
    },
]
const app = {
    images : JSON.parse(localStorage.images || '[]'),
    mode : localStorage.mode || modes[0],
    theme : localStorage.theme || themes[0],
    duration : localStorage.duration || 2,
    count: 0,
    slideIndex: 0,
    commandIndex: 0,
    temp:[],
    preview:[],
    isRunning: false,
    isDelay: false,
    interval: null,
}
const handleFile = file => {
    if(file?.type.startsWith('image/')){
        const render = new FileReader()
        render.onload = () => {
            const fileName = String(file.name).replace(/\.[^/.]+/g , '').replace(/[-_\s]+/g , ' ') 
            app.preview.push({
                src:render.result,
                caption: fileName
            })
            app.images.push({
                src:render.result,
                caption: fileName
            })
            renderPreview()
            renderOrder()
            renderSlide()
        }
        render.readAsDataURL(file)
    }else{
        alert('Please upload photo');
    }
}
const handleUpload = () => {
    ['dragover' , 'dragleave','drop'].forEach(event => dropFile.addEventListener(event , e => {
        e.preventDefault()
        e.stopPropagation()
        if(event === 'dragover') dropFile.classList.add('dragover')
        else if(event === 'dragleave') dropFile.classList.remove('dragover')
        else if(event === 'drop') dropFile.classList.remove('dragover') , handleFile(e.dataTransfer.files[0])
    }))
    selectFile.addEventListener('change' , e => {
        handleFile(e.target.files[0])
        selectFile.value = ''
    })
}
const handleOrder = () => {
    let dragIndex = null
    const figures = order.querySelectorAll('figure')
    figures.forEach(figure => {
        figure.addEventListener('dragover' , e => e.preventDefault())
        figure.addEventListener('dragstart' , () => dragIndex = Number(figure.dataset.index))
        figure.addEventListener('dragend' , () => dragIndex = null)
        figure.addEventListener('drop' , () => {
            const dropIndex = Number(figure.dataset.index)
            if(dragIndex == dropIndex || dragIndex == null) return
            const [item] = app.images.splice(dragIndex , 1)
            app.images.splice(dropIndex , 0 , item)
            renderOrder()
            renderSlide()
        })
    })
}
const handleConfig = () => {
    optionModes.forEach((mode , index) => mode.addEventListener('change' , () => {
        app.mode = modes[index]
        renderSlide()
    }))
    optionThemes.forEach((theme , index) => theme.addEventListener('change' , () => {
        app.theme = themes[index]
        renderSlide()
    }))
    duration.addEventListener('change' , () => {
        app.duration = duration.value
        renderSlide()
    })
    optionModes[modes.indexOf(app.mode)].click()
    optionThemes[themes.indexOf(app.theme)].click()
    duration.value = app.duration
    btns[0].addEventListener('click' , () => slide.requestFullscreen())
    btns[1].addEventListener('click' , () => {
        app.preview = [...samples]
        app.images = [...samples]
        renderPreview()
        renderOrder()
        renderSlide()
    })
    btns[2].addEventListener('change' , e => {
        const file = e.target.files[0]
        if(!file) return
        const render = new FileReader()
        render.onload = () => {
            try{
                const importJSON = JSON.parse(render.result)
                if(importJSON.images && importJSON.mode && importJSON.theme && importJSON.duration){
                    app.images = importJSON.images
                    app.mode = importJSON.mode
                    app.theme = importJSON.theme
                    app.duration = importJSON.duration
                    optionModes[modes.indexOf(app.mode)].click()
                    optionThemes[themes.indexOf(app.theme)].click()
                    duration.value = app.duration
                    app.preview = [...app.images]
                    renderPreview()
                    renderOrder()
                    renderSlide()
                }else{
                    alert('JSON format file is wrong.')
                }
            }catch (error){
                console.log(error)
            }
        }
        render.readAsText(file)
    })
    btns[3].addEventListener('click' , () => {
        const exportJSON = JSON.stringify(app)
        const blob = new Blob([exportJSON] , {type:'application/json'})
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        const pad = x => String(x).padStart(2 , '0')
        const now = new Date()
        a.download = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}.json`
        a.click()
    })
    btns[4].addEventListener('click' , () => {
        localStorage.clear()
        app.images = []
        app.preview = []
        slide.innerHTML = ''
        order.innerHTML = ''
        preview.innerHTML = ''
    })
}
const handleKey = () => {
    window.addEventListener('keydown' , e => {
        if(e.key != 'Escape') e.preventDefault()
        if(app.mode == 'manual'){
            switch(e.key){
                case 'ArrowLeft':
                    return play(false)
                case 'ArrowRight':
                    return play()
                default: break;
            }
        }
        if((e.key == 'k' && e.ctrlKey) || e.key == '/'){
            app.commandIndex = 0
            renderCommand()
            dialog.showModal()
        }
        if(dialog.open){
            switch(e.key){
                case 'ArrowUp':
                    app.commandIndex = Math.max(0 , app.commandIndex-1)
                    renderCommand()
                    break
                case 'ArrowDown':
                    app.commandIndex = Math.min( dialogOption.length - 1 , app.commandIndex+1)
                    renderCommand()
                    break
                case 'Enter':
                    if(app.commandIndex < modes.length){
                        optionModes[app.commandIndex].click()
                    }else{
                        optionThemes[app.commandIndex - modes.length].click()
                    }
                    dialog.close()
                    break
                default: break;
            }
        }
    })
}
const renderCommand = () => {
    dialogOption.forEach(item => item.classList?.remove('select'))
    dialogOption[app.commandIndex].classList.add('select')
}
const renderPreview = async () => {
    if(app.isRunning) return
    app.isRunning = true
    while(app.preview.length > 0){
        preview.innerHTML = `<img src="${app.preview[0].src}" height="100" alt="">`
        await new Promise(resolve => setTimeout(resolve , 2000))
        app.preview.shift()
    }
    preview.innerHTML = ''
    app.isRunning = false
}
const renderOrder = () => {
    if(app.images.length == 0) return
    order.innerHTML = ''
    app.images.forEach((img , index) => order.insertAdjacentHTML('beforeend' , `<figure draggable="true" data-index="${index}"><img src="${img.src}" height="100" alt=""></figure>`))
    handleOrder()
}  
const renderSlide = () => {
    localStorage.mode = app.mode
    localStorage.theme = app.theme
    localStorage.duration = duration.value
    if(app.images.length == 0) return
    localStorage.images = JSON.stringify(app.images)
    app.count = 0
    app.slideIndex = 0
    app.temp = [...app.images]
    app.temp.shift()
    clearInterval(app.interval)
    const captions = String(app.images[0].caption).split(' ').map((word , index) => `<span style="--index:${index+1};">${word}</span>`).join(' ')
    slide.innerHTML = `
        <figure
            class="theme-${app.theme}"
            style="
                --direct:0;
                --deg:${Math.floor(Math.random() * 11) - 5}deg;
                --zIndex:-${app.count};
                --halfWidth:${Number(slide.clientWidth) / 2}px;
                --duration:${Number(app.duration) + 1}s;
            "
        >
            <div class="img" style="background: url(${app.images[0].src}) no-repeat left;background-size: 200% 100%;"></div>
            <div class="img" style="background: url(${app.images[0].src}) no-repeat right;background-size: 200% 100%;"></div>
            <figcaption>${captions}</figcaption>
        </figure>
    `
    if(app.mode == modes[1] || app.mode == modes[2]) app.interval = setInterval(play , Number(app.duration) * 1000)
}
const play = async (isRight = true) => {
    if(app.images.length == 0 || app.isDelay) return
    app.isDelay = true
    app.count++
    isRight ? app.slideIndex++ : app.slideIndex--
    let src = app.images[Math.abs(app.slideIndex) % app.images.length].src
    let caption = app.images[Math.abs(app.slideIndex) % app.images.length].caption
    if(app.mode == 'random'){
        if(app.temp.length == 0) app.temp = [...app.images]
        const randomIndex = Math.floor(Math.random() * app.temp.length)
        src = app.temp[randomIndex].src
        caption = app.temp[randomIndex].caption
        app.temp.splice(randomIndex,1)
    }
    const captions = String(caption).split(' ').map((word , index) => `<span style="--index:${index+1};">${word}</span>`).join(' ')
    slide.insertAdjacentHTML('beforeend',`
        <figure
            class="theme-${app.theme}"
            style="
                --direct:${isRight ? -1 : 1};
                --deg:${Math.floor(Math.random() * 11) - 5}deg;
                --zIndex:-${app.count};
                --halfWidth:${Number(slide.clientWidth) / 2}px;
                --duration:${Number(app.duration) + 1}s;
            "
        >
            <div class="img" style="background: url(${src}) no-repeat left;background-size: 200% 100%;"></div>
            <div class="img" style="background: url(${src}) no-repeat right;background-size: 200% 100%;"></div>
            <figcaption>${captions}</figcaption>
        </figure>
    `)
    const figures = slide.querySelectorAll('figure')
    figures.forEach(figure => figure.style.setProperty('--halfWidth' , `${slide.clientWidth / 2}px`))
    if(figures.length > app.images.length * 2) figures[0].remove()
    await new Promise(resolve => setTimeout(resolve , 1000))
    figures[figures.length - 1].style.setProperty('--direct' , 0)
    figures[figures.length - 2]?.style.setProperty('--direct' , isRight ? 1 : -1)
    figures[figures.length - 2]?.classList.add('active')
    app.isDelay = false
}
const initial = () => {
    handleUpload()
    handleConfig()
    handleKey()
    renderPreview()
    renderOrder()
    renderSlide()
}
initial()