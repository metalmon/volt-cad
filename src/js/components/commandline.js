import "../../css/Commandline.css";
import React, { Component } from "react";
import { translateCommandNames } from "../i18n";

export default class Commandline extends Component{
  constructor(props){
    super(props)
    this.state = {};

    this.commandLineRef = React.createRef();
  }

  componentDidMount() {
    this.props.core.commandLine.setUpdateFunction(this.commandLineUpdateCallback.bind(this));
  }

  componentDidUpdate(prevProps) {
    if (prevProps.core !== this.props.core) {
      this.props.core.commandLine.setUpdateFunction(this.commandLineUpdateCallback.bind(this));
    }
  }

  // callback passed to the core.commandline class to update this cmd_line value
  commandLineUpdateCallback(commandLineValue) {
    /*
     * Имя активной команды ядро складывает в строку САМО: «Line- Укажите
     * начальную точку:». Внутри это идентификатор и меняться не должен, а на
     * экране английскому слову не место — поэтому подменяем здесь, на границе
     * показа.
     */
    this.commandLineRef.current.value = translateCommandNames(commandLineValue);
  }

  render(){
    return <div className="commandline">

      <input
        className="cmdLine" onMouseDown={(e) => {e.preventDefault()}} ref={this.commandLineRef}
        tabIndex='-1'
      />
      <label className="coordLabel">{this.props.mousePos}</label>
    </div>;
  };

}